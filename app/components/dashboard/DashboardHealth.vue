<script setup lang="ts">
import BaseCard from "~/components/cards/BaseCard.vue"
import type { DashboardData } from "~/composables/useDashboardData"

const props = defineProps<{
	data: DashboardData
}>()

const { dateTimeProps } = useDateTimeFormat()

const recentReportsStrip = computed(() =>
	props.data.reports.slice(0, 12).reverse()
)

const priorityBreakdown = computed(() => {
	const total = props.data.counts.cases
	const pct = (n: number) => (total > 0 ? (n / total) * 100 : 0)
	return [
		{
			label: "High",
			count: props.data.counts.highPriorityCases,
			pct: pct(props.data.counts.highPriorityCases),
			barClass: "bg-red-500",
			badgeClass: "bg-red-500/20 text-red-400"
		},
		{
			label: "Medium",
			count: props.data.counts.mediumPriorityCases,
			pct: pct(props.data.counts.mediumPriorityCases),
			barClass: "bg-yellow-500",
			badgeClass: "bg-yellow-500/20 text-yellow-400"
		},
		{
			label: "Low",
			count: props.data.counts.lowPriorityCases,
			pct: pct(props.data.counts.lowPriorityCases),
			barClass: "bg-neutral-400",
			badgeClass: "bg-neutral-500/20 text-neutral-300"
		}
	]
})

const attentionItems = computed(() => {
	const items: {
		label: string
		detail: string
		icon: string
		colorClass: string
		to: string
	}[] = []

	if (props.data.metrics.openHighFailuresCount > 0) {
		items.push({
			label: `${props.data.metrics.openHighFailuresCount} High-priority failure${props.data.metrics.openHighFailuresCount === 1 ? "" : "s"}`,
			detail: "Failed or blocked in active runs",
			icon: "i-lucide-flame",
			colorClass: "text-red-400 bg-red-500/10",
			to: "/runs"
		})
	}

	if (props.data.readyToReportRuns.length > 0) {
		items.push({
			label: `${props.data.readyToReportRuns.length} Run${props.data.readyToReportRuns.length === 1 ? "" : "s"} ready to report`,
			detail: "All test cases completed, no report filed",
			icon: "i-lucide-file-check-2",
			colorClass: "text-lime-400 bg-lime-500/10",
			to: `/runs/${props.data.readyToReportRuns[0]!.id}`
		})
	}

	if (props.data.counts.ungroupedCases > 0) {
		items.push({
			label: `${props.data.counts.ungroupedCases} Ungrouped test case${props.data.counts.ungroupedCases === 1 ? "" : "s"}`,
			detail: "Not assigned to any case group",
			icon: "i-lucide-folder-open",
			colorClass: "text-yellow-400 bg-yellow-500/10",
			to: "/cases"
		})
	}

	return items
})
</script>

<template>
	<div class="flex flex-col gap-6">
		<!-- Top Row: Release Health + Needs Attention -->
		<div class="grid grid-cols-1 xl:grid-cols-3 gap-4">
			<!-- Aggregate Health Card -->
			<BaseCard class="xl:col-span-2">
				<template #header>
					<div class="flex flex-wrap items-center justify-between gap-2">
						<div>
							<h2 class="text-lg font-semibold text-neutral-100">
								Overall Testing Pulse
							</h2>
							<p class="text-xs text-neutral-400">
								Aggregate progress across
								{{ data.metrics.activeRunCount }} active
								{{ data.metrics.activeRunCount === 1 ? "run" : "runs" }}
								and recent report outcomes
							</p>
						</div>
						<div
							v-if="data.metrics.recentPassRate !== null"
							class="text-right shrink-0"
						>
							<div class="text-2xl font-bold text-neutral-100">
								{{ data.metrics.recentPassRate }}%
							</div>
							<div class="text-xs text-neutral-400">
								Pass rate (last {{ data.metrics.recentReportSampleSize }})
							</div>
						</div>
					</div>
				</template>
				<template #default>
					<div class="flex flex-col gap-5 pt-2">
						<div>
							<div
								class="text-xs font-medium uppercase tracking-wider text-neutral-400 mb-2"
							>
								Active Runs Breakdown
							</div>
							<TestStatusBar
								v-if="
									(data.metrics.aggregateStatusStats.find(
										(s) => s.value === 'total'
									)?.number ?? 0) > 0
								"
								:status-stats="data.metrics.aggregateStatusStats"
							/>
							<p v-else class="text-sm text-neutral-500">
								No active run cases in progress right now.
							</p>
						</div>

						<div v-if="recentReportsStrip.length > 0">
							<div
								class="flex items-center justify-between text-xs uppercase tracking-wider text-neutral-400 mb-2"
							>
								<span>Recent Report History (oldest → newest)</span>
								<NuxtLink
									to="/reports"
									class="normal-case text-primary-400 hover:underline"
								>
									View all {{ data.counts.reports }}
								</NuxtLink>
							</div>
							<div class="flex items-center gap-1.5">
								<UTooltip
									v-for="report in recentReportsStrip"
									:key="report.id"
									:text="`${report.title} — ${report.pass ? 'Passed' : 'Failed'}`"
								>
									<NuxtLink
										:to="`/reports/${report.id}`"
										class="h-7 flex-1 min-w-3 rounded-md transition-transform hover:scale-y-110"
										:class="
											report.pass
												? 'bg-lime-500/80 hover:bg-lime-400'
												: 'bg-red-500/80 hover:bg-red-400'
										"
									/>
								</UTooltip>
							</div>
						</div>
					</div>
				</template>
			</BaseCard>

			<!-- Needs Attention -->
			<BaseCard>
				<template #header>
					<div class="flex items-center justify-between">
						<h2 class="text-lg font-semibold text-neutral-100">
							Needs Attention
						</h2>
						<UIcon name="i-lucide-sparkles" class="w-4 h-4 text-primary-400" />
					</div>
				</template>
				<template #default>
					<div v-if="attentionItems.length > 0" class="flex flex-col gap-2.5">
						<NuxtLink
							v-for="item in attentionItems"
							:key="item.label"
							:to="item.to"
							class="flex items-start gap-3 p-2.5 rounded-lg border border-neutral-800 hover:border-neutral-700 hover:bg-neutral-800/40 transition-colors"
						>
							<div class="p-2 rounded-lg shrink-0" :class="item.colorClass">
								<UIcon :name="item.icon" class="w-4 h-4" />
							</div>
							<div class="min-w-0">
								<div class="text-sm font-medium text-neutral-100">
									{{ item.label }}
								</div>
								<div class="text-xs text-neutral-400">
									{{ item.detail }}
								</div>
							</div>
						</NuxtLink>
					</div>
					<div
						v-else
						class="py-6 flex flex-col items-center justify-center gap-2 text-center"
					>
						<UIcon name="i-lucide-shield-check" class="w-8 h-8 text-lime-500" />
						<p class="text-sm font-medium text-neutral-200">
							Everything looks healthy!
						</p>
						<p class="text-xs text-neutral-500">
							No high-priority failures, unfiled reports, or ungrouped cases.
						</p>
					</div>
				</template>
			</BaseCard>
		</div>

		<!-- Run Groups Spotlight -->
		<div class="flex flex-col gap-3">
			<div class="flex items-center justify-between gap-2">
				<div class="flex items-center gap-2">
					<h2 class="text-lg font-semibold text-neutral-100">Run Groups</h2>
					<UBadge color="neutral" variant="soft" class="rounded-full">
						{{ data.counts.runGroups }}
					</UBadge>
				</div>
				<UButton
					to="/run-groups"
					size="xs"
					color="neutral"
					variant="ghost"
					trailing-icon="i-lucide-arrow-right"
				>
					All Run Groups
				</UButton>
			</div>

			<div
				v-if="data.runGroups.length > 0"
				class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3"
			>
				<BaseCard
					v-for="group in data.runGroups.slice(0, 6)"
					:key="group.id"
					class="flex flex-col justify-between"
				>
					<template #header>
						<div class="flex items-start justify-between gap-3">
							<NuxtLink
								:to="`/run-groups/${group.id}`"
								class="flex items-center gap-3 min-w-0 group"
							>
								<RunGroupImage
									:src="group.image_url"
									:alt="`${group.title} image`"
									size="sm"
									fallback
								/>
								<div class="min-w-0">
									<div
										class="font-semibold text-neutral-100 group-hover:text-primary-400 group-hover:underline truncate"
									>
										{{ group.title }}
									</div>
									<div class="text-xs text-neutral-500">
										{{ group.runCount }}
										{{ group.runCount === 1 ? "run" : "runs" }} ·
										{{ group.reportCount }}
										{{ group.reportCount === 1 ? "report" : "reports" }}
									</div>
								</div>
							</NuxtLink>
							<UBadge
								v-if="group.latestReport"
								:color="group.latestReport.pass ? 'success' : 'error'"
								:label="group.latestReport.pass ? 'Passed' : 'Failed'"
								variant="soft"
								size="sm"
								class="rounded-full shrink-0"
							/>
							<UBadge
								v-else
								color="neutral"
								label="No reports"
								variant="soft"
								size="sm"
								class="rounded-full shrink-0"
							/>
						</div>
					</template>
					<template #default>
						<div
							class="flex items-center justify-between gap-2 pt-1 text-xs text-neutral-400"
						>
							<div class="flex items-center gap-2">
								<span v-if="group.activeRunCount > 0" class="text-primary-400">
									{{ group.activeRunCount }} active
								</span>
								<span v-else class="text-neutral-500">No active runs</span>
							</div>
							<div class="flex items-center gap-1">
								<UButton
									v-if="group.primary_channel_url"
									:to="group.primary_channel_url"
									target="_blank"
									external
									size="xs"
									color="neutral"
									variant="ghost"
									icon="i-simple-icons-discord"
								>
									Channel
								</UButton>
								<UButton
									v-if="group.secondary_channel_url"
									:to="group.secondary_channel_url"
									target="_blank"
									external
									size="xs"
									color="neutral"
									variant="ghost"
									icon="i-simple-icons-discord"
								>
									#2
								</UButton>
							</div>
						</div>
					</template>
				</BaseCard>
			</div>
			<BaseCard v-else>
				<template #default>
					<p class="pt-4 text-sm text-neutral-500">No run groups yet.</p>
				</template>
			</BaseCard>
		</div>

		<!-- Bottom Row: Latest Reports + Case Priority Breakdown -->
		<div class="grid grid-cols-1 xl:grid-cols-2 gap-4">
			<!-- Latest Reports -->
			<BaseCard>
				<template #header>
					<div class="flex items-center justify-between">
						<h2 class="text-lg font-semibold text-neutral-100">
							Latest Reports
						</h2>
						<UButton
							to="/reports"
							size="xs"
							color="neutral"
							variant="ghost"
							trailing-icon="i-lucide-arrow-right"
						>
							View all
						</UButton>
					</div>
				</template>
				<template #default>
					<div
						v-if="data.reports.length > 0"
						class="divide-y divide-neutral-800"
					>
						<div
							v-for="report in data.reports.slice(0, 5)"
							:key="report.id"
							class="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
						>
							<div class="min-w-0">
								<NuxtLink
									:to="`/reports/${report.id}`"
									class="font-medium text-neutral-100 hover:text-primary-400 hover:underline block truncate"
								>
									{{ report.title }}
								</NuxtLink>
								<div class="text-xs text-neutral-500 flex items-center gap-2">
									<span>{{ report.creator?.username || "Unknown" }}</span>
									<span>·</span>
									<NuxtTime
										:datetime="report.created_at"
										v-bind="dateTimeProps"
									/>
								</div>
							</div>
							<UBadge
								:color="report.pass ? 'success' : 'error'"
								:label="report.pass ? 'Passed' : 'Failed'"
								variant="soft"
								size="sm"
								class="rounded-full shrink-0"
							/>
						</div>
					</div>
					<p v-else class="text-sm text-neutral-500">No reports yet.</p>
				</template>
			</BaseCard>

			<!-- Test Suite Composition -->
			<BaseCard>
				<template #header>
					<div class="flex items-center justify-between">
						<h2 class="text-lg font-semibold text-neutral-100">
							Case Coverage & Priority
						</h2>
						<UButton
							to="/cases"
							size="xs"
							color="neutral"
							variant="ghost"
							trailing-icon="i-lucide-arrow-right"
						>
							Manage cases
						</UButton>
					</div>
				</template>
				<template #default>
					<div class="flex flex-col gap-4">
						<div>
							<div
								class="h-2.5 w-full rounded-full bg-neutral-800 flex overflow-hidden mb-3"
							>
								<div
									v-for="item in priorityBreakdown"
									:key="item.label"
									class="h-full transition-all duration-200"
									:class="item.barClass"
									:style="{ width: `${item.pct}%` }"
								/>
							</div>
							<div class="flex flex-wrap items-center gap-3 text-sm">
								<div
									v-for="item in priorityBreakdown"
									:key="item.label"
									class="flex items-center gap-1.5"
								>
									<UBadge
										:ui="{ base: `${item.badgeClass} rounded-full` }"
										size="sm"
									>
										{{ item.label }}
									</UBadge>
									<span class="text-neutral-300 font-medium">
										{{ item.count }}
									</span>
								</div>
								<span class="text-neutral-500 ml-auto text-xs">
									{{ data.counts.cases }} total cases
								</span>
							</div>
						</div>

						<div
							class="grid grid-cols-3 gap-2 pt-2 border-t border-neutral-800"
						>
							<NuxtLink
								to="/plans"
								class="rounded-lg bg-neutral-800/50 hover:bg-neutral-800 p-3 transition-colors"
							>
								<div class="text-xl font-bold text-neutral-100">
									{{ data.counts.plans }}
								</div>
								<div class="text-xs text-neutral-400">Test Plans</div>
							</NuxtLink>
							<NuxtLink
								to="/cases"
								class="rounded-lg bg-neutral-800/50 hover:bg-neutral-800 p-3 transition-colors"
							>
								<div class="text-xl font-bold text-neutral-100">
									{{ data.counts.caseGroups }}
								</div>
								<div class="text-xs text-neutral-400">Case Groups</div>
							</NuxtLink>
							<NuxtLink
								to="/runs"
								class="rounded-lg bg-neutral-800/50 hover:bg-neutral-800 p-3 transition-colors"
							>
								<div class="text-xl font-bold text-neutral-100">
									{{ data.counts.runs }}
								</div>
								<div class="text-xs text-neutral-400">Total Runs</div>
							</NuxtLink>
						</div>
					</div>
				</template>
			</BaseCard>
		</div>
	</div>
</template>
