<script setup lang="ts">
import { computed, inject } from 'vue';
import { missingField, substitute, type Row } from './batch';
import { links } from './library';
import { barcode, barcodeCache } from './barcode';
import type { Design } from './model';
const props = defineProps<{ design: Design; fields?: Row }>();
const cache = inject(barcodeCache, undefined);
const sheet = computed(() => props.design.sheet);
const art = computed(() =>
    props.design.elements
        .filter((e) => !e.hidden)
        .map((e) => {
            const value =
                'value' in e
                    ? substitute(e.value ?? '', props.fields ?? {})
                    : '';
            const pt = e.type === 'text' ? (e.size * 25400) / 72 : 0;
            const lines = value.split('\n');
            const src =
                e.type === 'image'
                    ? typeof e.asset === 'number'
                        ? links.asset(e.asset)
                        : e.asset
                    : e.type === 'code'
                      ? barcode(e, value, cache)
                      : '';
            return { e, pt, lines, src };
        }),
);
</script>
<template>
    <svg
        class="artwork block h-full w-full overflow-hidden bg-white"
        :viewBox="'0 0 ' + sheet.sw + ' ' + sheet.sh"
        :style="{
            borderRadius:
                sheet.shape === 'circle'
                    ? '50%'
                    : sheet.shape === 'round'
                      ? '8% / 15%'
                      : '0',
        }"
        xmlns="http://www.w3.org/2000/svg"
    >
        <g
            v-for="{ e, pt, lines, src } in art"
            :key="e.id"
            :transform="
                'translate(' +
                e.x +
                ' ' +
                e.y +
                ') rotate(' +
                e.angle +
                ' ' +
                e.w / 2 +
                ' ' +
                e.h / 2 +
                ')'
            "
            :data-missing="
                ('value' in e && missingField(e.value, fields ?? {})) ||
                undefined
            "
        >
            <text
                v-if="e.type === 'text'"
                :data-width="e.w"
                :data-height="e.h"
                :font-size="pt"
                :font-family="
                    e.font === 'serif' ? 'serif' : e.font + ' Variable'
                "
                :font-weight="e.weight"
                :fill="e.color"
                :text-anchor="e.align"
                style="white-space: pre"
            >
                <tspan
                    v-for="(line, i) in lines"
                    :key="i"
                    :x="
                        e.align === 'start'
                            ? 0
                            : e.align === 'end'
                              ? e.w
                              : e.w / 2
                    "
                    :y="
                        e.h / 2 +
                        (i - (lines.length - 1) / 2) * pt * e.leading +
                        pt * 0.34
                    "
                >
                    {{ line }}
                </tspan>
            </text>
            <template v-else-if="e.type === 'image' || e.type === 'code'">
                <image
                    v-if="src"
                    :href="src"
                    :width="e.w"
                    :height="e.h"
                    :opacity="e.type === 'image' ? e.opacity : 1"
                    :preserveAspectRatio="
                        e.type === 'image' && !e.contain
                            ? 'none'
                            : 'xMidYMid meet'
                    "
                />
                <rect
                    v-else
                    data-invalid="true"
                    :width="e.w"
                    :height="e.h"
                    fill="#fee2e2"
                    stroke="#dc2626"
                    stroke-width="200"
                />
            </template>
            <g
                v-else
                :fill="e.outline ? 'none' : e.fill"
                :stroke="e.stroke"
                :stroke-width="e.width"
            >
                <ellipse
                    v-if="e.type === 'ellipse'"
                    :cx="e.w / 2"
                    :cy="e.h / 2"
                    :rx="Math.max(0, (e.w - e.width) / 2)"
                    :ry="Math.max(0, (e.h - e.width) / 2)"
                />
                <line
                    v-else-if="e.type === 'line'"
                    :x2="e.w"
                    :y1="e.h / 2"
                    :y2="e.h / 2"
                />
                <rect
                    v-else
                    :x="e.width / 2"
                    :y="e.width / 2"
                    :width="Math.max(0, e.w - e.width)"
                    :height="Math.max(0, e.h - e.width)"
                />
            </g>
        </g>
    </svg>
</template>
