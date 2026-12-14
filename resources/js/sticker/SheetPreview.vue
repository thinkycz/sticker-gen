<script setup lang="ts">
import { slot, type Sheet } from './model';
defineProps<{ s: Sheet }>();
</script>
<template>
    <svg
        :viewBox="'0 0 ' + s.w + ' ' + s.h"
        aria-hidden="true"
        class="sheet-thumbnail border bg-white shadow-sm"
        :style="{ aspectRatio: s.w / s.h }"
    >
        <rect
            :x="s.left"
            :y="s.top"
            :width="s.w - s.left - s.right"
            :height="s.h - s.top - s.bottom"
            fill="#f1f5f9"
        />
        <rect
            v-for="i in s.rows * s.cols"
            :key="i"
            v-bind="slot(s, i - 1)"
            :width="s.sw"
            :height="s.sh"
            :rx="
                s.shape === 'circle'
                    ? s.sw / 2
                    : s.shape === 'round'
                      ? s.sw * 0.08
                      : 0
            "
            :ry="
                s.shape === 'circle'
                    ? s.sh / 2
                    : s.shape === 'round'
                      ? s.sh * 0.15
                      : 0
            "
            fill="#ccfbf1"
            stroke="#0f766e"
            stroke-width="250"
        />
    </svg>
</template>
