<script setup lang="ts">
import { Link } from '@inertiajs/vue3';
import { useI18n } from 'vue-i18n';

withDefaults(
    defineProps<{
        href?: string;
    }>(),
    {
        href: '/',
    },
);

const { t } = useI18n();
</script>

<template>
    <Link :href="href" class="flex items-center gap-3 font-medium select-none">
        <div
            class="flex h-9 w-9 items-center justify-center rounded-xl bg-primary font-heading text-base font-bold text-white shadow-[0_2px_8px_rgba(15,23,42,0.2)]"
        >
            <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                class="size-6"
            >
                <path
                    d="M5 3h14q2 0 2 2v9l-7 7H5q-2 0-2-2V5q0-2 2-2ZM14 21v-5q0-2 2-2h5M7 8h10M7 12h4"
                />
            </svg>
        </div>
        <div class="text-left">
            <h1
                class="mb-0.5 font-heading text-sm font-bold tracking-tight text-on-surface leading-none"
            >
                Sticker Gen
            </h1>
            <p
                class="font-mono text-[9px] font-semibold tracking-wider text-on-surface-variant uppercase opacity-75 leading-none"
            >
                {{ t('brand.subtitle') }}
            </p>
        </div>
    </Link>
</template>
