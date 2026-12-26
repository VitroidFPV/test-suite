<script setup lang="ts">
import BaseCard from "~/components/cards/BaseCard.vue"
import type { DashboardData } from "~/composables/useDashboardData"

const props = defineProps<{
	data: DashboardData
}>()

const { dateTimeProps } = useDateTimeFormat()

const navTiles = computed(() => [
	{
		label: "Test Cases",
		count: props.data.counts.cases,
		sub: `${props.data.counts.caseGroups} groups`,
		icon: "i-lucide-book-text",
		to: "/cases"
	},
	{
		label: "Test Plans",
		count: props.data.counts.plans,
		sub: "Reusable suites",
		icon: "i-lucide-book-check",
		to: "/plans"
	},
	{
		label: "Run Groups",
		count: props.data.counts.runGroups,
		sub: "Release buckets",
		icon: "i-lucide-library-big",
		to: "/run-groups"
	},
	{
		label: "Test Runs",
		count: props.data.counts.runs,
		sub: `${props.data.metrics.activeRunCount} active`,
		icon: "i-lucide-book-up",
		to: "/runs"
	},
	{
		label: "Test Reports",
		count: props.data.counts.reports,
		sub:
			props.data.metrics.recentPassRate !== null
				? `${props.data.metrics.recentPassRate}% recent pass`
				: "Snapshots",
		icon: "i-lucide-clipboard-list",
		to: "/reports"
	}
])

const compactRuns = computed(() =>
	(props.data.activeRuns.length > 0
		? props.data.activeRuns
		: props.data.runs
	).slice(0, 6)
)
</script>

<template>
	<div class="flex flex-col gap-5">
		<!-- Quick Jump Stat Tiles -->
		<div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
			<NuxtLink
				v-for="tile in navTiles"
				:key="tile.to"
				:to="tile.to"
				class="group rounded-xl border border-neutral-800 bg-neutral-900/60 hover:border-primary-500/40 hover:bg-neutral-900 p-4 transition-colors flex flex-col gap-2"
			>
				<div class="flex items-center justify-between text-neutral-400">
					<span class="text-xs font-medium uppercase tracking-wider">
						{{ tile.label }}
					</span>
					<UIcon
						:name="tile.icon"
						class="w-4 h-4 group-hover:text-primary-400 transition-colors"
					/>
				</div>
				<div class="text-2xl font-bold text-neutral-100">
					{{ tile.count }}
				</div>
				<div class="text-xs text-neutral-500">{{ tile.sub }}</div>
			</NuxtLink>
		</div>

		<!-- 3-Column Balanced Hub -->
		<div class="grid grid-cols-1 xl:grid-cols-3 gap-4 items-start">
			<!-- Column 1: Active Runs -->
			<BaseCard>
				<template #header>
					<div class="flex items-center justify-between">
						<div class="flex items-center gap-2">
							<UIcon name="i-lucide-book-up" class="w-4 h-4 text-primary-400" />
							<h2 class="font-semibold text-neutral-100">
								{{ data.activeRuns.length > 0 ? "Active Runs" : "Recent Runs" }}
							</h2>
						</div>
						<UButton
							to="/runs"
							size="xs"
							color="neutral"
							variant="ghost"
							trailing-icon="i-lucide-arrow-right"
						>
							All
						</UButton>
					</div>
				</template>
				<template #default>
					<div
						v-if="compactRuns.length > 0"
						class="divide-y divide-neutral-800"
					>
						<div
							v-for="run in compactRuns"
							:key="run.id"
							class="py-3 first:pt-0 last:pb-0 flex flex-col gap-2"
						>
							<div class="flex items-start justify-between gap-2">
								<NuxtLink
									:to="`/runs/${run.id}`"
									class="font-medium text-neutral-100 hover:text-primary-400 hover:underline leading-snug"
								>
									{{ run.title }}
								</NuxtLink>
								<span class="text-xs text-neutral-400 shrink-0">
									{{ run.progressPercent }}%
								</span>
							</div>

							<!-- Mini progress bar -->
							<div
								v-if="run.counts.total > 0"
								class="h-1.5 w-full rounded-full bg-neutral-800 flex overflow-hidden"
							>
								<div
									class="h-full bg-lime-500"
									:style="{
										width: `${(run.counts.passed / run.counts.total) * 100}%`
									}"
								/>
								<div
									class="h-full bg-yellow-500"
									:style="{
										width: `${(run.counts.blocked / run.counts.total) * 100}%`
									}"
								/>
								<div
									class="h-full bg-red-500"
									:style="{
										width: `${(run.counts.failed / run.counts.total) * 100}%`
									}"
								/>
							</div>

							<div
								class="flex items-center justify-between gap-2 text-xs text-neutral-500"
							>
								<div class="flex items-center gap-2">
									<span class="text-lime-500">{{ run.counts.passed }}P</span>
									<span v-if="run.counts.failed" class="text-red-400">
										{{ run.counts.failed }}F
									</span>
									<span v-if="run.counts.blocked" class="text-yellow-400">
										{{ run.counts.blocked }}B
									</span>
									<span v-if="run.counts.not_run">
										{{ run.counts.not_run }} left
									</span>
								</div>
								<UBadge
									v-if="run.isReadyToReport"
									color="success"
									variant="soft"
									size="xs"
									class="rounded-full"
								>
									Ready
								</UBadge>
							</div>
						</div>
					</div>
					<p v-else class="text-sm text-neutral-500">No runs yet.</p>
				</template>
			</BaseCard>

			<!-- Column 2: Latest Reports -->
			<BaseCard>
				<template #header>
					<div class="flex items-center justify-between">
						<div class="flex items-center gap-2">
							<UIcon
								name="i-lucide-clipboard-list"
								class="w-4 h-4 text-primary-400"
							/>
							<h2 class="font-semibold text-neutral-100">Latest Reports</h2>
						</div>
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
				</template>
				<template #default>
					<div
						v-if="data.reports.length > 0"
						class="divide-y divide-neutral-800"
					>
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
									size="xs"
									class="rounded-full shrink-0"
								/>
							</div>
							<div
								class="flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-500"
							>
								<div class="flex items-center gap-1.5 min-w-0">
									<NuxtLink
										v-for="group in report.runGroups.slice(0, 2)"
										:key="group.id"
										:to="`/run-groups/${group.id}`"
										class="inline-flex items-center gap-1 text-neutral-400 hover:text-primary-400 truncate"
									>
										<RunGroupImage
											:src="group.image_url"
											:alt="`${group.title} image`"
											size="xs"
											fallback
										/>
										<span class="truncate">{{ group.title }}</span>
									</NuxtLink>
									<span v-if="report.runGroups.length === 0">
										{{ report.creator?.username || "Unknown" }}
									</span>
								</div>
								<NuxtTime
									:datetime="report.created_at"
									v-bind="dateTimeProps"
								/>
							</div>
						</div>
					</div>
					<p v-else class="text-sm text-neutral-500">No reports yet.</p>
				</template>
			</BaseCard>

			<!-- Column 3: Recent Activity + Run Group Quick Links -->
			<div class="flex flex-col gap-4">
				<BaseCard>
					<template #header>
						<div class="flex items-center gap-2">
							<UIcon
								name="i-lucide-activity"
								class="w-4 h-4 text-primary-400"
							/>
							<h2 class="font-semibold text-neutral-100">Recent Activity</h2>
						</div>
					</template>
					<template #default>
						<div
							v-if="data.recentActivity.length > 0"
							class="divide-y divide-neutral-800"
						>
							<div
								v-for="item in data.recentActivity.slice(0, 6)"
								:key="item.id"
								class="py-2.5 first:pt-0 last:pb-0 flex items-start gap-2.5"
							>
								<UAvatar
									:src="item.creator?.avatar ?? ''"
									size="xs"
									class="rounded-full mt-0.5 shrink-0"
								/>
								<div class="min-w-0 flex-1">
									<div class="text-xs text-neutral-400">
										<span class="font-medium text-neutral-200">
											{{ item.creator?.username || "Someone" }}
										</span>
										{{
											item.type === "report"
												? "filed a report"
												: "started a run"
										}}
									</div>
									<NuxtLink
										:to="item.to"
										class="text-sm font-medium text-neutral-100 hover:text-primary-400 hover:underline block truncate"
									>
										{{ item.title }}
									</NuxtLink>
									<NuxtTime
										:datetime="item.created_at"
										class="text-xs text-neutral-500"
										v-bind="dateTimeProps"
									/>
								</div>
							</div>
						</div>
						<p v-else class="text-sm text-neutral-500">No activity yet.</p>
					</template>
				</BaseCard>

				<BaseCard v-if="data.runGroups.length > 0">
					<template #header>
						<div class="flex items-center justify-between">
							<div class="flex items-center gap-2">
								<UIcon
									name="i-lucide-library-big"
									class="w-4 h-4 text-primary-400"
								/>
								<h2 class="font-semibold text-neutral-100">Run Groups</h2>
							</div>
							<UButton
								to="/run-groups"
								size="xs"
								color="neutral"
								variant="ghost"
								trailing-icon="i-lucide-arrow-right"
							>
								All
							</UButton>
						</div>
					</template>
					<template #default>
						<div class="flex flex-wrap gap-2">
							<NuxtLink
								v-for="group in data.runGroups.slice(0, 8)"
								:key="group.id"
								:to="`/run-groups/${group.id}`"
								class="inline-flex items-center gap-1.5 rounded-lg border border-neutral-800 bg-neutral-800/40 hover:border-primary-500/40 px-2.5 py-1.5 text-xs text-neutral-200 transition-colors"
							>
								<RunGroupImage
									:src="group.image_url"
									:alt="`${group.title} image`"
									size="xs"
									fallback
								/>
								<span>{{ group.title }}</span>
								<span
									v-if="group.latestReport"
									class="w-2 h-2 rounded-full"
									:class="
										group.latestReport.pass ? 'bg-lime-500' : 'bg-red-500'
									"
								/>
							</NuxtLink>
						</div>
					</template>
				</BaseCard>
			</div>
		</div>
	</div>
</template>
