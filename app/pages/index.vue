<script setup lang="ts">
import DashboardOperational from "~/components/dashboard/DashboardOperational.vue"
import DashboardHealth from "~/components/dashboard/DashboardHealth.vue"
import DashboardCompactHub from "~/components/dashboard/DashboardCompactHub.vue"
import BaseCard from "~/components/cards/BaseCard.vue"

useStablePageTitle({
	title: `Home | Test Suite`
})

type LayoutOption = "operational" | "health" | "compact"

const route = useRoute()
const router = useRouter()

const layoutOptions: {
	value: LayoutOption
	label: string
	icon: string
	description: string
}[] = [
	{
		value: "operational",
		label: "Operational",
		icon: "i-lucide-list-checks",
		description:
			"Active runs queue, live progress bars, and ready-to-report alerts"
	},
	{
		value: "health",
		label: "Quality & Health",
		icon: "i-lucide-heart-pulse",
		description:
			"Pass rate history, needs-attention callouts, run groups, and case priority"
	},
	{
		value: "compact",
		label: "Compact Hub",
		icon: "i-lucide-layout-grid",
		description:
			"Quick-jump stat tiles with a dense 3-column runs, reports, and activity view"
	}
]

const validLayouts = new Set<LayoutOption>(["operational", "health", "compact"])

const selectedLayout = computed<LayoutOption>({
	get() {
		const raw = route.query.layout
		if (typeof raw === "string" && validLayouts.has(raw as LayoutOption)) {
			return raw as LayoutOption
		}
		return "operational"
	},
	set(value) {
		router.replace({ query: { ...route.query, layout: value } })
	}
})

const activeOption = computed(
	() =>
		layoutOptions.find((o) => o.value === selectedLayout.value) ??
		layoutOptions[0]!
)

const { dashboard, pending, error, refresh } = useDashboardData()
</script>

<template>
	<PageWrapper
		:breadcrumbs="[{ label: 'Dashboard', to: '/' }]"
		title="Home"
		:error="error"
		@retry="refresh"
	>
		<template #title-trailing>
			<div class="flex flex-wrap items-center gap-2">
				<span class="text-xs text-neutral-400">Preview option:</span>
				<div
					class="inline-flex flex-wrap items-center gap-1 rounded-lg border border-neutral-800 bg-neutral-900/80 p-1"
				>
					<UButton
						v-for="option in layoutOptions"
						:key="option.value"
						size="xs"
						:icon="option.icon"
						:color="selectedLayout === option.value ? 'primary' : 'neutral'"
						:variant="selectedLayout === option.value ? 'soft' : 'ghost'"
						@click="selectedLayout = option.value"
					>
						{{ option.label }}
					</UButton>
				</div>
			</div>
		</template>

		<template #description>
			<p class="text-sm text-neutral-400">
				{{ activeOption.description }}
			</p>
		</template>

		<template #content>
			<!-- Loading skeleton -->
			<div v-if="pending && !dashboard" class="flex flex-col gap-5">
				<div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
					<BaseCard v-for="i in 4" :key="i">
						<template #default>
							<div class="pt-4 flex flex-col gap-2">
								<USkeleton class="h-4 w-24" />
								<USkeleton class="h-8 w-16" />
								<USkeleton class="h-3 w-32" />
							</div>
						</template>
					</BaseCard>
				</div>
				<div class="grid grid-cols-1 xl:grid-cols-3 gap-4">
					<BaseCard class="xl:col-span-2">
						<template #default>
							<div class="pt-4 flex flex-col gap-3">
								<USkeleton class="h-6 w-40" />
								<USkeleton class="h-24 w-full" />
								<USkeleton class="h-24 w-full" />
							</div>
						</template>
					</BaseCard>
					<BaseCard>
						<template #default>
							<div class="pt-4 flex flex-col gap-3">
								<USkeleton class="h-6 w-32" />
								<USkeleton class="h-14 w-full" />
								<USkeleton class="h-14 w-full" />
								<USkeleton class="h-14 w-full" />
							</div>
						</template>
					</BaseCard>
				</div>
			</div>

			<template v-else-if="dashboard">
				<DashboardOperational
					v-if="selectedLayout === 'operational'"
					:data="dashboard"
				/>
				<DashboardHealth
					v-else-if="selectedLayout === 'health'"
					:data="dashboard"
				/>
				<DashboardCompactHub v-else :data="dashboard" />
			</template>
		</template>
	</PageWrapper>
</template>
