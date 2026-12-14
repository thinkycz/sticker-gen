<script setup lang="ts">
import { computed } from 'vue';
import type { Design } from './model';
import { variables } from './batch';
import SheetPreview from './SheetPreview.vue';
import Artwork from './Artwork.vue';
const props = defineProps<{
    design: Design;
    preset: boolean;
    height: number;
}>();
const bounds = computed(() => {
    const { w, h, sw, sh } = props.design.sheet;
    const ratio = props.preset ? w / h : sw / sh;
    return {
        aspectRatio: ratio,
        width: 'min(85%, ' + props.height * ratio + 'rem)',
    };
});
</script>
<template>
    <SheetPreview v-if="preset" :s="design.sheet" :style="bounds" />
    <div v-else class="drop-shadow-sm" :style="bounds">
        <Artwork :design="design" :fields="variables(design, {}, 0, 0)" />
    </div>
</template>
