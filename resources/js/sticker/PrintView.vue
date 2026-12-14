<script setup lang="ts">
import {
    provide,
    ref,
    computed,
    nextTick,
    onMounted,
    onUnmounted,
    watch,
} from 'vue';
import { ArrowLeft, Printer } from '@lucide/vue';
import { useI18n } from 'vue-i18n';
import { slot, outside, type Design } from './model';
import { paginate, type Row } from './batch';
import { barcodeCache } from './barcode';
import Artwork from './Artwork.vue';

provide(barcodeCache, new Map());
const props = defineProps<{ design: Design; rows: Row[] }>();
defineEmits<{ close: [] }>();
const { t } = useI18n(),
    s = props.design.sheet;
const count = s.rows * s.cols;
const quantity = ref(props.rows.length ? 1 : count),
    column = ref(''),
    skipped = ref(new Set<number>()),
    calibration = ref(false);
const cut = ref(false),
    guides = ref(true),
    dx = ref(0),
    dy = ref(0),
    from = ref(1),
    to = ref<number | ''>(''),
    copies = ref(1),
    error = ref(''),
    busy = ref(false);
const pages = computed(() => {
    if (calibration.value) return [[]];
    try {
        return paginate(
            props.design,
            props.rows,
            quantity.value,
            column.value,
            skipped.value,
        );
    } catch {
        return [];
    }
});
const chosen = computed(() => {
    if (calibration.value) return [[]];
    if (
        !Number.isInteger(from.value) ||
        from.value < 1 ||
        (to.value !== '' &&
            (!Number.isInteger(to.value) ||
                to.value < from.value ||
                to.value > pages.value.length))
    )
        return [];
    return pages.value.slice(from.value - 1, to.value || undefined);
});
const jobs = computed(() =>
    Number.isInteger(copies.value) &&
    copies.value > 0 &&
    copies.value <= 50 &&
    chosen.value.length * copies.value <= 250 &&
    chosen.value.reduce((sum, page) => sum + page.length, 0) * copies.value <=
        5000
        ? Array.from({ length: copies.value }, () => chosen.value).flat()
        : [],
);
const root = ref<HTMLElement>();
const viewport = ref<HTMLElement>(),
    zoom = ref(0),
    fit = ref(1);
const observer = new ResizeObserver(([entry]) => {
    if (entry)
        fit.value = Math.min(
            1,
            ((entry.contentRect.width - 10) * 25400) / (s.w * 96),
        );
});
watch([jobs, dx, dy], () => (error.value = ''));
const style = document.createElement('style');
onMounted(() => {
    observer.observe(viewport.value!);
    style.textContent =
        '@media print{@page{size:' +
        s.w / 1000 +
        'mm ' +
        s.h / 1000 +
        'mm;margin:0}}';
    document.head.append(style);
});
onUnmounted(() => {
    observer.disconnect();
    style.remove();
});
function position(pos: number) {
    const { x, y } = slot(s, pos);
    return {
        left: x / 1000 + Number(dx.value) + 'mm',
        top: y / 1000 + Number(dy.value) + 'mm',
        width: s.sw / 1000 + 'mm',
        height: s.sh / 1000 + 'mm',
        borderRadius:
            s.shape === 'circle'
                ? '50%'
                : s.shape === 'round'
                  ? '8% / 15%'
                  : '',
    };
}
async function print() {
    if (!root.value) return;
    error.value = '';
    busy.value = true;
    try {
        await nextTick();
        await document.fonts.ready;
        const area = root.value;
        if (!jobs.value.length) throw Error('invalidData');
        if (!calibration.value) {
            if (area.querySelector('[data-missing]')) throw Error('missing');
            if (area.querySelector('[data-invalid]'))
                throw Error('barcodeError');
            if (!props.design.elements.some((e) => !e.hidden))
                throw Error('empty');
            const texts =
                area.querySelectorAll<SVGTextElement>('text[data-width]');
            const last = slot(s, count - 1);
            if (
                s.left + dx.value * 1000 < 0 ||
                s.top + dy.value * 1000 < 0 ||
                last.x + s.sw + dx.value * 1000 > s.w ||
                last.y + s.sh + dy.value * 1000 > s.h ||
                props.design.elements.some((e) => !e.hidden && outside(e, s)) ||
                Array.from(texts).some((node) => {
                    const box = node.getBBox();
                    return (
                        box.width > Number(node.dataset.width) + 5 ||
                        box.height > Number(node.dataset.height) + 5
                    );
                })
            ) {
                if (!confirm(t('sg.overflow'))) return;
            }
            const sources = new Set(
                Array.from(area.querySelectorAll('image'), (n) =>
                    n.getAttribute('href')!,
                ),
            );
            const pending = [...sources];
            await Promise.all(
                Array.from(
                    { length: Math.min(pending.length, 8) },
                    async () => {
                        while (pending.length) {
                            const src = pending.pop()!;
                            const img = new Image();
                            img.src = src;
                            await img.decode();
                        }
                    },
                ),
            );
        }
        await new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(resolve)),
        );
        if (root.value?.isConnected) window.print();
    } catch (e) {
        error.value = t(
            'sg.' +
                (e instanceof Error &&
                ['missing', 'barcodeError', 'empty', 'invalidData'].includes(
                    e.message,
                )
                    ? e.message
                    : 'imageError'),
        );
    } finally {
        busy.value = false;
    }
}
</script>
<template>
    <div
        class="flex min-h-0 flex-1 flex-col gap-3 overflow-auto bg-slate-200 p-3 lg:flex-row"
    >
        <div
            :inert="busy"
            class="panel w-full shrink-0 self-start max-h-[45%] overflow-auto lg:max-h-full lg:w-72"
        >
            <div class="sticky top-0 z-10 flex justify-between gap-2 bg-white">
                <button class="minor" @click="$emit('close')">
                    <ArrowLeft :size="16" />{{ t('sg.editor') }}</button
                ><button
                    class="action"
                    :disabled="busy || !jobs.length"
                    @click="print"
                >
                    <Printer :size="16" />{{ t('sg.print') }}
                </button>
            </div>
            <p class="text-xs">
                {{ s.w / 1000 }} × {{ s.h / 1000 }} mm · {{ t('sg.scale') }}
            </p>
            <p
                v-if="error || !jobs.length"
                role="alert"
                class="text-sm text-red-700"
            >
                {{ error || t('sg.limit') }}
            </p>
            <div class="flex items-center justify-between gap-2">
                <select
                    v-model.number="zoom"
                    class="control"
                    :aria-label="t('sg.fit')"
                >
                    <option :value="0">{{ t('sg.fit') }}</option>
                    <option
                        v-for="n in [0.5, 0.75, 1, 1.5, 2]"
                        :key="n"
                        :value="n"
                    >
                        {{ n * 100 }}%
                    </option></select
                ><span class="shrink-0 text-xs"
                    >{{ t('sg.pages') }} · {{ jobs.length }}</span
                >
            </div>
            <div class="grid grid-cols-2 gap-3">
                <label class="field"
                    >{{ t(rows.length ? 'sg.quantity' : 'sg.total')
                    }}<input
                        v-model.number="quantity"
                        :disabled="!!column"
                        class="control"
                        type="number"
                        min="1"
                /></label>
                <label class="field"
                    >{{ t('sg.copies')
                    }}<input
                        v-model.number="copies"
                        class="control"
                        type="number"
                        min="1"
                        max="50"
                /></label>
                <label v-if="rows.length" class="field col-span-2"
                    >{{ t('sg.quantityColumn')
                    }}<select v-model="column" class="control">
                        <option value="">—</option>
                        <option v-for="key in Object.keys(rows[0]!)" :key="key">
                            {{ key }}
                        </option>
                    </select></label
                >
                <label class="field"
                    >{{ t('sg.firstPage')
                    }}<input
                        v-model.number="from"
                        class="control"
                        type="number"
                        min="1"
                        :max="pages.length"
                /></label>
                <label class="field"
                    >{{ t('sg.to')
                    }}<input
                        v-model.number="to"
                        class="control"
                        type="number"
                        min="1"
                        :max="pages.length"
                        :placeholder="String(pages.length)"
                /></label>
                <label class="field"
                    >X ± mm<input
                        v-model.number="dx"
                        class="control"
                        type="number"
                        step=".1"
                /></label>
                <label class="field"
                    >Y ± mm<input
                        v-model.number="dy"
                        class="control"
                        type="number"
                        step=".1"
                /></label>
            </div>
            <label class="text-sm"
                ><input v-model="cut" type="checkbox" />
                {{ t('sg.cut') }}</label
            >
            <label class="text-sm"
                ><input v-model="guides" type="checkbox" />
                {{ t('sg.guides') }}</label
            >
            <label class="text-sm"
                ><input v-model="calibration" type="checkbox" />
                {{ t('sg.calibration') }}</label
            >
            <p class="text-xs">{{ t('sg.skip') }}</p>
            <div
                class="grid gap-1"
                :style="{
                    gridTemplateColumns:
                        'repeat(' + s.cols + ',minmax(18px,1fr))',
                }"
            >
                <button
                    v-for="i in count"
                    :key="i"
                    class="rounded border p-1 text-xs"
                    :class="
                        skipped.has(i - 1)
                            ? 'bg-slate-100 line-through'
                            : 'bg-teal-100'
                    "
                    :aria-pressed="skipped.has(i - 1)"
                    @click="
                        skipped.has(i - 1)
                            ? skipped.delete(i - 1)
                            : skipped.add(i - 1)
                    "
                >
                    {{ i }}
                </button>
            </div>
        </div>
        <div ref="viewport" class="min-h-0 min-w-0 flex-1 overflow-auto">
            <div
                ref="root"
                id="print-pages"
                :style="{ zoom: zoom || fit }"
                class="w-max min-w-full"
            >
                <section
                    v-for="(page, i) in jobs"
                    :key="i"
                    class="paper relative mx-auto mb-4 overflow-hidden bg-white shadow"
                    :style="{
                        width: s.w / 1000 + 'mm',
                        height: s.h / 1000 + 'mm',
                    }"
                >
                    <div
                        v-if="calibration || guides"
                        :class="{ 'print:hidden': !calibration }"
                    >
                        <div
                            v-for="p in count"
                            :key="p"
                            class="absolute grid place-items-center outline outline-dashed"
                            :class="
                                calibration
                                    ? 'outline-black'
                                    : 'outline-teal-200'
                            "
                            :style="position(p - 1)"
                        >
                            <span v-if="calibration">+</span>
                        </div>
                    </div>
                    <div
                        v-for="cell in page"
                        :key="cell.pos"
                        class="absolute"
                        :data-slot="cell.pos"
                        :style="position(cell.pos)"
                        :class="{
                            'outline outline-dashed outline-gray-400': cut,
                        }"
                    >
                        <Artwork :design="design" :fields="cell.fields" />
                    </div>
                </section>
            </div>
        </div>
    </div>
</template>
<style>
@media print {
    body:has(#print-pages),
    body:has(#print-pages) *:has(#print-pages) {
        display: block !important;
        position: static !important;
        height: auto !important;
        min-height: 0 !important;
        overflow: visible !important;
        margin: 0 !important;
        padding: 0 !important;
        background: white !important;
    }
    body:has(#print-pages)
        *:has(#print-pages)
        > *:not(:has(#print-pages), #print-pages),
    body:has(#print-pages) > *:not(:has(#print-pages)) {
        display: none !important;
    }
    #print-pages {
        zoom: 1 !important;
        width: auto;
        min-width: 0;
    }
    #print-pages .paper {
        break-after: page;
        break-inside: avoid;
        margin: 0;
        box-shadow: none;
        print-color-adjust: exact;
    }
    #print-pages .paper:last-child {
        break-after: auto;
    }
}
</style>
