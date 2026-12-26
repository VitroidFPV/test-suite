import type { Database, Tables } from "~/types/database.types"
import type { ResultType } from "~/types/resultTypes"
import { calculateReportOutcome } from "~/utils/calculateReportOutcome"
import { indexRunGroupsByRunId } from "~/utils/indexRunGroupsByRunId"
import { optionalDiscordUrl } from "~/utils/optionalDiscordUrl"

export type DashboardUser = Tables<"user_metadata">
export type DashboardRunGroupRef = {
	id: string
	title: string
	image_url: string | null
}

export interface DashboardStatusStat {
	title: string
	value: ResultType | "total"
	number: number
}

export interface DashboardRun {
	id: string
	title: string
	created_at: string
	created_by: string | null
	discussion_url: string | null
	creator?: DashboardUser
	groups: DashboardRunGroupRef[]
	counts: Record<ResultType, number> & { total: number }
	statusStats: DashboardStatusStat[]
	completedCount: number
	progressPercent: number
	highFailures: number
	openFailures: number
	hasReport: boolean
	isInProgress: boolean
	isReadyToReport: boolean
	projectedOutcome: {
		pass: boolean
		reason: string
	}
}

export interface DashboardReport {
	id: string
	title: string
	run: string
	runTitle: string
	created_at: string
	created_by: string
	pass: boolean
	suggested_pass: boolean | null
	suggestion_reason: string | null
	isOverridden: boolean
	discussion_url: string | null
	creator?: DashboardUser
	runGroups: DashboardRunGroupRef[]
}

export interface DashboardRunGroupSummary {
	id: string
	title: string
	description: string | null
	image_url: string | null
	primary_channel_url: string | null
	secondary_channel_url: string | null
	created_at: string
	runCount: number
	activeRunCount: number
	reportCount: number
	latestReport?: DashboardReport
	latestActivityAt: string
}

export interface DashboardActivityItem {
	id: string
	type: "run" | "report"
	title: string
	to: string
	created_at: string
	creator?: DashboardUser
	pass?: boolean
	groups: DashboardRunGroupRef[]
}

export interface DashboardData {
	runs: DashboardRun[]
	activeRuns: DashboardRun[]
	readyToReportRuns: DashboardRun[]
	reports: DashboardReport[]
	runGroups: DashboardRunGroupSummary[]
	recentActivity: DashboardActivityItem[]
	counts: {
		cases: number
		caseGroups: number
		plans: number
		runGroups: number
		runs: number
		reports: number
		ungroupedCases: number
		highPriorityCases: number
		mediumPriorityCases: number
		lowPriorityCases: number
	}
	metrics: {
		activeRunCount: number
		readyToReportCount: number
		openFailuresCount: number
		openHighFailuresCount: number
		recentPassRate: number | null
		recentPassedCount: number
		recentReportSampleSize: number
		aggregateStatusStats: DashboardStatusStat[]
	}
}

function buildStatusStats(
	counts: Record<ResultType, number> & { total: number }
): DashboardStatusStat[] {
	return [
		{ title: "Passed", value: "passed", number: counts.passed },
		{ title: "Blocked", value: "blocked", number: counts.blocked },
		{ title: "Failed", value: "failed", number: counts.failed },
		{ title: "Skipped", value: "skipped", number: counts.skipped },
		{ title: "Not Run", value: "not_run", number: counts.not_run },
		{ title: "Total", value: "total", number: counts.total }
	]
}

export function useDashboardData() {
	const supabase = useSupabaseClient<Database>()

	const {
		data: dashboard,
		pending,
		error,
		refresh
	} = useAsyncData<DashboardData>(
		"dashboard-overview",
		async () => {
			const [
				runsRes,
				runCaseLinksRes,
				reportsRes,
				runGroupsRes,
				runGroupLinksRes,
				casesRes,
				caseGroupLinksRes,
				plansCountRes,
				caseGroupsCountRes
			] = await Promise.all([
				supabase
					.from("test_runs")
					.select("id, title, created_at, created_by, discussion_url")
					.is("deleted_at", null)
					.order("created_at", { ascending: false }),
				supabase.from("test_run_case_links").select("run, case, result"),
				supabase
					.from("test_run_reports")
					.select(
						"id, title, run, run_title, created_at, created_by, pass, suggested_pass, suggestion_reason, discussion_url, run_groups"
					)
					.is("deleted_at", null)
					.order("created_at", { ascending: false }),
				supabase
					.from("test_run_groups")
					.select(
						"id, title, description, image_url, primary_channel_url, secondary_channel_url, created_at"
					)
					.is("deleted_at", null)
					.order("created_at", { ascending: false }),
				supabase.from("test_run_group_links").select("run, group"),
				supabase
					.from("test_cases")
					.select("id, priority")
					.is("deleted_at", null),
				supabase.from("test_case_group_links").select("case"),
				supabase
					.from("test_plans")
					.select("id", { count: "exact", head: true })
					.is("deleted_at", null),
				supabase
					.from("test_case_groups")
					.select("id", { count: "exact", head: true })
					.is("deleted_at", null)
			])

			const firstError =
				runsRes.error ||
				runCaseLinksRes.error ||
				reportsRes.error ||
				runGroupsRes.error ||
				runGroupLinksRes.error ||
				casesRes.error ||
				caseGroupLinksRes.error ||
				plansCountRes.error ||
				caseGroupsCountRes.error

			if (firstError) {
				throw createSupabaseError(firstError)
			}

			const rawRuns = runsRes.data ?? []
			const rawRunCaseLinks = runCaseLinksRes.data ?? []
			const rawReports = reportsRes.data ?? []
			const rawRunGroups = runGroupsRes.data ?? []
			const rawRunGroupLinks = runGroupLinksRes.data ?? []
			const rawCases = casesRes.data ?? []
			const rawCaseGroupLinks = caseGroupLinksRes.data ?? []

			// Fetch user metadata for all run/report creators
			const userIds = [
				...new Set([
					...rawRuns
						.map((r) => r.created_by)
						.filter((id): id is string => Boolean(id)),
					...rawReports
						.map((r) => r.created_by)
						.filter((id): id is string => Boolean(id))
				])
			]

			const usersById = new Map<string, DashboardUser>()
			if (userIds.length > 0) {
				const { data: usersData, error: usersError } = await supabase.rpc(
					"get_user_metadata",
					{ user_ids: userIds }
				)
				if (usersError) {
					throw createSupabaseError(usersError)
				}
				for (const u of usersData ?? []) {
					usersById.set(u.id, u)
				}
			}

			// Active case priority map & priority counts
			const casePriorityById = new Map<
				string,
				Database["public"]["Enums"]["priority_string"] | null
			>()
			let highPriorityCases = 0
			let mediumPriorityCases = 0
			let lowPriorityCases = 0
			for (const c of rawCases) {
				casePriorityById.set(c.id, c.priority)
				const effective = c.priority ?? "medium"
				if (effective === "high") highPriorityCases++
				else if (effective === "low") lowPriorityCases++
				else mediumPriorityCases++
			}

			const groupedCaseIds = new Set(rawCaseGroupLinks.map((l) => l.case))
			const ungroupedCases = rawCases.filter(
				(c) => !groupedCaseIds.has(c.id)
			).length

			// Index run groups by run id
			const groupsByRunId = indexRunGroupsByRunId(
				rawRunGroups,
				rawRunGroupLinks
			)

			// Runs that already have a report
			const reportedRunIds = new Set(rawReports.map((r) => r.run))

			// Group run-case links by run id (filtering deleted cases)
			const caseLinksByRunId = new Map<
				string,
				{
					result: ResultType
					priority: Database["public"]["Enums"]["priority_string"] | null
				}[]
			>()
			for (const link of rawRunCaseLinks) {
				if (!casePriorityById.has(link.case)) continue
				const list = caseLinksByRunId.get(link.run) ?? []
				list.push({
					result: link.result,
					priority: casePriorityById.get(link.case) ?? null
				})
				caseLinksByRunId.set(link.run, list)
			}

			// Build enriched runs
			const runs: DashboardRun[] = rawRuns.map((run) => {
				const links = caseLinksByRunId.get(run.id) ?? []
				const counts: Record<ResultType, number> & { total: number } = {
					passed: 0,
					blocked: 0,
					failed: 0,
					skipped: 0,
					not_run: 0,
					total: links.length
				}
				let highFailures = 0

				for (const item of links) {
					counts[item.result]++
					if (
						(item.priority ?? "medium") === "high" &&
						(item.result === "failed" || item.result === "blocked")
					) {
						highFailures++
					}
				}

				const completedCount = counts.total - counts.not_run
				const progressPercent =
					counts.total > 0
						? Math.round((completedCount / counts.total) * 100)
						: 0
				const hasReport = reportedRunIds.has(run.id)
				const isInProgress =
					counts.not_run > 0 || (counts.total === 0 && !hasReport)
				const isReadyToReport =
					counts.total > 0 && counts.not_run === 0 && !hasReport
				const projectedOutcome = calculateReportOutcome(links)

				return {
					id: run.id,
					title: run.title || "Untitled Run",
					created_at: run.created_at,
					created_by: run.created_by,
					discussion_url: optionalDiscordUrl(run.discussion_url) ?? null,
					creator: run.created_by ? usersById.get(run.created_by) : undefined,
					groups: (groupsByRunId.get(run.id) ?? []).map((g) => ({
						id: g.id,
						title: g.title,
						image_url: g.image_url
					})),
					counts,
					statusStats: buildStatusStats(counts),
					completedCount,
					progressPercent,
					highFailures,
					openFailures: counts.failed + counts.blocked,
					hasReport,
					isInProgress,
					isReadyToReport,
					projectedOutcome
				}
			})

			const activeRuns = runs.filter(
				(run) => run.isInProgress || run.isReadyToReport
			)
			const readyToReportRuns = runs.filter((run) => run.isReadyToReport)

			// Build enriched reports
			const reports: DashboardReport[] = rawReports.map((report) => {
				const parsedGroups = (
					Array.isArray(report.run_groups) ? report.run_groups : []
				) as DashboardRunGroupRef[]
				return {
					id: report.id,
					title: report.title || "Untitled Report",
					run: report.run,
					runTitle: report.run_title ?? "Unknown run",
					created_at: report.created_at,
					created_by: report.created_by,
					pass: report.pass,
					suggested_pass: report.suggested_pass,
					suggestion_reason: report.suggestion_reason,
					isOverridden:
						report.suggested_pass !== null &&
						report.suggested_pass !== report.pass,
					discussion_url: optionalDiscordUrl(report.discussion_url) ?? null,
					creator: usersById.get(report.created_by),
					runGroups: parsedGroups
				}
			})

			// Build run group summaries
			const runsByGroupId = new Map<string, DashboardRun[]>()
			for (const run of runs) {
				for (const g of run.groups) {
					const list = runsByGroupId.get(g.id) ?? []
					list.push(run)
					runsByGroupId.set(g.id, list)
				}
			}

			const reportsByGroupId = new Map<string, DashboardReport[]>()
			for (const report of reports) {
				for (const g of report.runGroups) {
					const list = reportsByGroupId.get(g.id) ?? []
					list.push(report)
					reportsByGroupId.set(g.id, list)
				}
			}

			const runGroups: DashboardRunGroupSummary[] = rawRunGroups
				.map((group) => {
					const groupRuns = runsByGroupId.get(group.id) ?? []
					const groupReports = reportsByGroupId.get(group.id) ?? []
					const latestReport = groupReports[0]
					const latestRunDate = groupRuns[0]?.created_at ?? ""
					const latestReportDate = latestReport?.created_at ?? ""
					const latestActivityAt =
						latestRunDate > latestReportDate
							? latestRunDate
							: latestReportDate || group.created_at

					return {
						id: group.id,
						title: group.title,
						description: group.description,
						image_url: group.image_url,
						primary_channel_url:
							optionalDiscordUrl(group.primary_channel_url) ?? null,
						secondary_channel_url:
							optionalDiscordUrl(group.secondary_channel_url) ?? null,
						created_at: group.created_at,
						runCount: groupRuns.length,
						activeRunCount: groupRuns.filter(
							(r) => r.isInProgress || r.isReadyToReport
						).length,
						reportCount: groupReports.length,
						latestReport,
						latestActivityAt
					}
				})
				.sort((a, b) => b.latestActivityAt.localeCompare(a.latestActivityAt))

			// Aggregate active run case counts
			const aggregateCounts: Record<ResultType, number> & { total: number } = {
				passed: 0,
				blocked: 0,
				failed: 0,
				skipped: 0,
				not_run: 0,
				total: 0
			}
			let openFailuresCount = 0
			let openHighFailuresCount = 0

			for (const run of activeRuns) {
				aggregateCounts.passed += run.counts.passed
				aggregateCounts.blocked += run.counts.blocked
				aggregateCounts.failed += run.counts.failed
				aggregateCounts.skipped += run.counts.skipped
				aggregateCounts.not_run += run.counts.not_run
				aggregateCounts.total += run.counts.total
				openFailuresCount += run.openFailures
				openHighFailuresCount += run.highFailures
			}

			// Recent pass rate (last 12 reports)
			const recentSample = reports.slice(0, 12)
			const recentPassedCount = recentSample.filter((r) => r.pass).length
			const recentPassRate =
				recentSample.length > 0
					? Math.round((recentPassedCount / recentSample.length) * 100)
					: null

			// Unified recent activity
			const recentActivity: DashboardActivityItem[] = [
				...runs.slice(0, 10).map((run) => ({
					id: `run-${run.id}`,
					type: "run" as const,
					title: run.title,
					to: `/runs/${run.id}`,
					created_at: run.created_at,
					creator: run.creator,
					groups: run.groups
				})),
				...reports.slice(0, 10).map((report) => ({
					id: `report-${report.id}`,
					type: "report" as const,
					title: report.title,
					to: `/reports/${report.id}`,
					created_at: report.created_at,
					creator: report.creator,
					pass: report.pass,
					groups: report.runGroups
				}))
			]
				.sort((a, b) => b.created_at.localeCompare(a.created_at))
				.slice(0, 10)

			return {
				runs,
				activeRuns,
				readyToReportRuns,
				reports,
				runGroups,
				recentActivity,
				counts: {
					cases: rawCases.length,
					caseGroups: caseGroupsCountRes.count ?? 0,
					plans: plansCountRes.count ?? 0,
					runGroups: rawRunGroups.length,
					runs: rawRuns.length,
					reports: rawReports.length,
					ungroupedCases,
					highPriorityCases,
					mediumPriorityCases,
					lowPriorityCases
				},
				metrics: {
					activeRunCount: activeRuns.length,
					readyToReportCount: readyToReportRuns.length,
					openFailuresCount,
					openHighFailuresCount,
					recentPassRate,
					recentPassedCount,
					recentReportSampleSize: recentSample.length,
					aggregateStatusStats: buildStatusStats(aggregateCounts)
				}
			}
		},
		{ lazy: true }
	)

	return {
		dashboard,
		pending,
		error,
		refresh
	}
}
