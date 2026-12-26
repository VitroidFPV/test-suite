<script setup lang="ts">
import BaseCard from "~/components/cards/BaseCard.vue"
import type { DashboardData } from "~/composables/useDashboardData"

const props = defineProps<{
	data: DashboardData
}>()

const user = useSupabaseUser()
const { dateTimeProps } = useDateTimeFormat()

const runFilter = ref<"all" | "mine">("all")

const displayedRuns = computed(() => {
	const base =
		props.data.activeRuns.length > 0
			? props.data.activeRuns
			: props.data.runs.slice(0, 6)
	if (runFilter.value === "mine" && user.value?.id) {
		return base.filter((run) => run.created_by === user.value?.id)
	}
	return base.slice(0, 8)
})

const showingFallbackRecentRuns = computed(
	() => props.data.activeRuns.length === 0 && props.data.runs.length > 0
)

const libraryItems = computed(() => [
	{
		label: "Test Cases",
		count: props.data.counts.cases,
		icon: "i-lucide-book-text",
		to: "/cases"
	},
	{
		label: "Test Plans",
		count: props.data.counts.plans,
		icon: "i-lucide-book-check",
		to: "/plans"
	},
	{
		label: "Run Groups",
		count: props.data.counts.runGroups,
		icon: "i-lucide-library-big",
		to: "/run-groups"
	},
	{
		label: "Test Runs",
		count: props.data.counts.runs,
		icon: "i-lucide-book-up",
		to: "/runs"
	},
	{
		label: "Test Reports",
		count: props.data.counts.reports,
		icon: "i-lucide-clipboard-list",
		to: "/reports"
	}
])
</script>

<template>
	<div class="flex flex-col gap-5">
		<!-- KPI Strip -->
		<div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
			<BaseCard>
				<template #default>
					<div class="pt-4 flex items-start justify-between gap-3">
						<div class="flex flex-col gap-1">
							<span class="text-xs uppercase tracking-wider text-neutral-400">
								Active Runs
							</span>
							<span class="text-3xl font-bold text-neutral-100">
								{{ data.metrics.activeRunCount }}
							</span>
							<span class="text-xs text-neutral-500">
								{{ data.counts.runs }} total runs
							</span>
						</div>
						<div class="p-2.5 rounded-lg bg-primary-500/10 text-primary-400">
							<UIcon name="i-lucide-play-circle" class="w-5 h-5" />
						</div>
					</div>
				</template>
			</BaseCard>

			<BaseCard>
				<template #default>
					<div class="pt-4 flex items-start justify-between gap-3">
						<div class="flex flex-col gap-1">
							<span class="text-xs uppercase tracking-wider text-neutral-400">
								Ready to Report
							</span>
							<span class="text-3xl font-bold text-neutral-100">
								{{ data.metrics.readyToReportCount }}
							</span>
							<span class="text-xs text-neutral-500">
								Finished runs without a report
							</span>
						</div>
						<div class="p-2.5 rounded-lg bg-lime-500/10 text-lime-400">
							<UIcon name="i-lucide-file-check-2" class="w-5 h-5" />
						</div>
					</div>
				</template>
			</BaseCard>

			<BaseCard>
				<template #default>
					<div class="pt-4 flex items-start justify-between gap-3">
						<div class="flex flex-col gap-1">
							<span class="text-xs uppercase tracking-wider text-neutral-400">
								Open Failures / Blocked
							</span>
							<span class="text-3xl font-bold text-neutral-100">
								{{ data.metrics.openFailuresCount }}
							</span>
							<span class="text-xs text-neutral-500">
								<span
									v-if="data.metrics.openHighFailuresCount > 0"
									class="text-red-400 font-medium"
								>
									{{ data.metrics.openHighFailuresCount }} high priority
								</span>
								<span v-else>No high-priority failures</span>
							</span>
						</div>
						<div class="p-2.5 rounded-lg bg-red-500/10 text-red-400">
							<UIcon name="i-lucide-alert-triangle" class="w-5 h-5" />
						</div>
					</div>
				</template>
			</BaseCard>

			<BaseCard>
				<template #default>
					<div class="pt-4 flex items-start justify-between gap-3">
						<div class="flex flex-col gap-1">
							<span class="text-xs uppercase tracking-wider text-neutral-400">
								Recent Pass Rate
							</span>
							<span class="text-3xl font-bold text-neutral-100">
								{{
									data.metrics.recentPassRate !== null
										? `${data.metrics.recentPassRate}%`
										: "—"
								}}
							</span>
							<span class="text-xs text-neutral-500">
								{{ data.metrics.recentPassedCount }} of
								{{ data.metrics.recentReportSampleSize }} latest reports
							</span>
						</div>
						<div class="p-2.5 rounded-lg bg-neutral-500/15 text-neutral-300">
							<UIcon name="i-lucide-trending-up" class="w-5 h-5" />
						</div>
					</div>
				</template>
			</BaseCard>
		</div>

		<!-- Ready to report banner -->
		<div
			v-if="data.readyToReportRuns.length > 0"
			class="rounded-xl border border-lime-500/30 bg-lime-500/5 px-4 py-3 flex flex-wrap items-center justify-between gap-3"
		>
			<div class="flex items-center gap-3 min-w-0">
				<UIcon
					name="i-lucide-clipboard-check"
					class="w-5 h-5 text-lime-400 shrink-0"
				/>
				<div class="text-sm text-neutral-200">
					<span class="font-semibold text-lime-400">
						{{ data.readyToReportRuns.length }}
						{{ data.readyToReportRuns.length === 1 ? "run is" : "runs are" }}
						finished
					</span>
					<span class="text-neutral-400">
						and waiting for a report:
						<template
							v-for="(run, idx) in data.readyToReportRuns.slice(0, 3)"
							:key="run.id"
						>
							<NuxtLink
								:to="`/runs/${run.id}`"
								class="text-neutral-100 hover:text-primary-400 underline"
							>
								{{ run.title }}
							</NuxtLink>
							<span v-if="idx < Math.min(data.readyToReportRuns.length, 3) - 1"
								>,
							</span>
						</template>
						<span v-if="data.readyToReportRuns.length > 3">
							and {{ data.readyToReportRuns.length - 3 }} more
						</span>
					</span>
				</div>
			</div>
			<UButton
				to="/reports"
				size="xs"
				color="success"
				variant="soft"
				icon="i-lucide-plus"
			>
				Go to Reports
			</UButton>
		</div>

		<!-- Main 2-column content -->
		<div class="grid grid-cols-1 xl:grid-cols-3 gap-5 items-start">
			<!-- Left: Active Runs Queue -->
			<div class="xl:col-span-2 flex flex-col gap-3">
				<div class="flex flex-wrap items-center justify-between gap-2">
					<div class="flex items-center gap-2">
						<h2 class="text-lg font-semibold text-neutral-100">
							{{ showingFallbackRecentRuns ? "Recent Runs" : "Active Runs" }}
						</h2>
						<UBadge color="neutral" variant="soft" class="rounded-full">
							{{ displayedRuns.length }}
						</UBadge>
					</div>
					<div class="flex items-center gap-2">
						<div class="inline-flex rounded-lg bg-neutral-800/80 p-0.5">
							<UButton
								size="xs"
								:variant="runFilter === 'all' ? 'soft' : 'ghost'"
								:color="runFilter === 'all' ? 'primary' : 'neutral'"
								@click="runFilter = 'all'"
							>
								All
							</UButton>
							<UButton
								size="xs"
								:variant="runFilter === 'mine' ? 'soft' : 'ghost'"
								:color="runFilter === 'mine' ? 'primary' : 'neutral'"
								@click="runFilter = 'mine'"
							>
								My Runs
							</UButton>
						</div>
						<UButton
							to="/runs"
							size="xs"
							color="neutral"
							variant="ghost"
							trailing-icon="i-lucide-arrow-right"
						>
							All Runs
						</UButton>
					</div>
				</div>

				<div v-if="displayedRuns.length > 0" class="flex flex-col gap-3">
					<BaseCard v-for="run in displayedRuns" :key="run.id">
						<template #header>
							<div class="flex flex-wrap items-start justify-between gap-3">
								<div class="flex flex-col gap-1 min-w-0">
									<div class="flex flex-wrap items-center gap-2">
										<NuxtLink
											:to="`/runs/${run.id}`"
											class="font-semibold text-base text-neutral-100 hover:text-primary-400 hover:underline truncate"
										>
											{{ run.title }}
										</NuxtLink>
										<UBadge
											v-if="run.isReadyToReport"
											color="success"
											variant="soft"
											size="sm"
											class="rounded-full"
										>
											Ready to Report
										</UBadge>
										<UTooltip
											v-else-if="run.counts.total > 0"
											:text="run.projectedOutcome.reason"
										>
											<UBadge
												:color="run.projectedOutcome.pass ? 'success' : 'error'"
												variant="subtle"
												size="sm"
												class="rounded-full"
											>
												Projected:
												{{ run.projectedOutcome.pass ? "Pass" : "Fail" }}
											</UBadge>
										</UTooltip>
									</div>
								</div>
								<div class="flex items-center gap-2 shrink-0">
									<span class="text-xs font-medium text-neutral-400">
										{{ run.completedCount }}/{{ run.counts.total }} ({{
											run.progressPercent
										}}%)
									</span>
									<UButton
										v-if="run.discussion_url"
										:to="run.discussion_url"
										target="_blank"
										external
										size="xs"
										color="neutral"
										variant="ghost"
										icon="i-simple-icons-discord"
										aria-label="Open Discord discussion"
									/>
								</div>
							</div>
						</template>
						<template #default>
							<div class="flex flex-col gap-3">
								<TestStatusBar
									v-if="run.counts.total > 0"
									:status-stats="run.statusStats"
								/>
								<p v-else class="text-xs text-neutral-500">
									No test cases assigned to this run yet.
								</p>
								<div
									class="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-neutral-400"
								>
									<div class="flex flex-wrap items-center gap-2">
										<div class="flex items-center gap-1.5">
											<UAvatar
												:src="run.creator?.avatar ?? ''"
												size="2xs"
												class="rounded-full"
											/>
											<span>{{ run.creator?.username || "Unknown user" }}</span>
										</div>
										<template v-if="run.groups.length > 0">
											<USeparator orientation="vertical" class="h-4" />
											<NuxtLink
												v-for="group in run.groups"
												:key="group.id"
												:to="`/run-groups/${group.id}`"
												class="inline-flex items-center gap-1 hover:text-primary-400 hover:underline"
											>
												<RunGroupImage
													:src="group.image_url"
													:alt="`${group.title} image`"
													size="xs"
													fallback
												/>
												<span>{{ group.title }}</span>
											</NuxtLink>
										</template>
									</div>
									<NuxtTime :datetime="run.created_at" v-bind="dateTimeProps" />
								</div>
							</div>
						</template>
					</BaseCard>
				</div>
				<BaseCard v-else>
					<template #default>
						<div
							class="py-8 flex flex-col items-center justify-center gap-2 text-center"
						>
							<UIcon
								name="i-lucide-check-circle-2"
								class="w-8 h-8 text-lime-500"
							/>
							<p class="text-neutral-200 font-medium">
								{{
									runFilter === "mine"
										? "You have no active test runs."
										: "All test runs are complete!"
								}}
							</p>
							<UButton
								to="/runs"
								size="xs"
								color="primary"
								variant="soft"
								icon="i-lucide-plus"
							>
								View or Start a Run
							</UButton>
						</div>
					</template>
				</BaseCard>
			</div>

			<!-- Right Sidebar: Recent Reports + Library -->
			<div class="flex flex-col gap-5">
				<!-- Recent Reports -->
				<div class="flex flex-col gap-3">
					<div class="flex items-center justify-between gap-2">
						<h2 class="text-lg font-semibold text-neutral-100">
							Recent Reports
						</h2>
						<UButton
							to="/reports"
							size="xs"
							color="neutral"
							variant="ghost"
							trailing-icon="i-lucide-arrow-right"
						>
							All
						</UButton>
					</div>

					<BaseCard v-if="data.reports.length > 0">
						<template #default>
							<div class="pt-4 divide-y divide-neutral-800">
								<div
									v-for="report in data.reports.slice(0, 6)"
									:key="report.id"
									class="py-3 first:pt-0 last:pb-0 flex flex-col gap-1.5"
								>
									<div class="flex items-start justify-between gap-2">
										<NuxtLink
											:to="`/reports/${report.id}`"
											class="font-medium text-neutral-100 hover:text-primary-400 hover:underline leading-snug"
										>
											{{ report.title }}
										</NuxtLink>
										<UBadge
											:color="report.pass ? 'success' : 'error'"
											:label="report.pass ? 'Passed' : 'Failed'"
											variant="soft"
											size="sm"
											class="rounded-full shrink-0"
										/>
									</div>
									<div
										class="flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-500"
									>
										<div class="flex items-center gap-1.5">
											<UAvatar
												:src="report.creator?.avatar ?? ''"
												size="3xs"
												class="rounded-full"
											/>
											<span>{{ report.creator?.username || "Unknown" }}</span>
											<UTooltip
												v-if="report.isOverridden"
												:text="
													report.suggestion_reason ||
													'Outcome was manually overridden'
												"
											>
												<UBadge
													color="warning"
													variant="subtle"
													size="xs"
													class="rounded-full"
												>
													Override
												</UBadge>
											</UTooltip>
										</div>
										<NuxtTime
											:datetime="report.created_at"
											v-bind="dateTimeProps"
										/>
									</div>
								</div>
							</div>
						</template>
					</BaseCard>
					<BaseCard v-else>
						<template #default>
							<p class="pt-4 text-sm text-neutral-500">No reports yet.</p>
						</template>
					</BaseCard>
				</div>

				<!-- Library Overview -->
				<div class="flex flex-col gap-3">
					<h2 class="text-lg font-semibold text-neutral-100">Test Library</h2>
					<BaseCard>
						<template #default>
							<div class="pt-4 flex flex-col gap-1">
								<NuxtLink
									v-for="item in libraryItems"
									:key="item.to"
									:to="item.to"
									class="flex items-center justify-between px-2.5 py-2 rounded-lg hover:bg-neutral-800/70 transition-colors"
								>
									<div class="flex items-center gap-2.5 text-neutral-200">
										<UIcon :name="item.icon" class="w-4 h-4 text-neutral-400" />
										<span class="font-medium">{{ item.label }}</span>
									</div>
									<span class="text-sm font-semibold text-neutral-400">
										{{ item.count }}
									</span>
								</NuxtLink>
							</div>
						</template>
					</BaseCard>
				</div>
			</div>
		</div>
	</div>
</template>
