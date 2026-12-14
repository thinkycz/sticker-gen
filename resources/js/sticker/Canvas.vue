<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { Minus, Plus, Maximize, RotateCw, Magnet, Hand } from '@lucide/vue';
import { useI18n } from 'vue-i18n';
import Artwork from './Artwork.vue';
import { clone, type Design, type Item } from './model';
import type { Row } from './batch';
const props = defineProps<{ design: Design; fields: Row }>();
const selected = defineModel<string[]>({ required: true });
const emit = defineEmits<{ start: []; end: [] }>();
const { t } = useI18n(),
    area = ref<HTMLElement>(),
    width = ref(0),
    height = ref(0),
    zoom = ref(0),
    snap = ref(true),
    pan = ref(false);
const shift = ref({ x: 0, y: 0 }),
    guides = ref(false);
const s = computed(() => props.design.sheet);
const ratio = computed(
    () =>
        zoom.value ||
        Math.max(
            0.00001,
            Math.min(
                (width.value - 64) / s.value.sw,
                (height.value - 120) / s.value.sh,
            ),
        ),
);
const actual = 96 / 25400;
const observer = new ResizeObserver(([entry]) => {
    if (entry) {
        width.value = entry.contentRect.width;
        height.value = entry.contentRect.height;
    }
});
onMounted(() => observer.observe(area.value!));
onUnmounted(() => observer.disconnect());
function fit() {
    zoom.value = 0;
    shift.value = { x: 0, y: 0 };
}
function scale(f: number) {
    zoom.value = Math.max(
        actual * 0.05,
        Math.min(actual * 100, ratio.value * f),
    );
}
function start(
    event: PointerEvent,
    e?: Item,
    mode: 'move' | 'size' | 'rotate' = 'move',
) {
    if (!event.isPrimary || event.button > 1) return;
    const target = event.currentTarget as HTMLElement;
    const isPan = pan.value || event.button === 1;
    if (!isPan) {
        if (!e) {
            selected.value = [];
            return;
        }
        if (event.shiftKey || event.metaKey) {
            selected.value = selected.value.includes(e.id)
                ? selected.value.filter((id) => id !== e.id)
                : [...selected.value, e.id];
            return;
        }
        if (!selected.value.includes(e.id)) selected.value = [e.id];
        if (e.locked) return;
    }
    target.setPointerCapture(event.pointerId);
    const box = (
        target.closest('[data-item]') ?? target
    ).getBoundingClientRect();
    const items = props.design.elements.filter(
        (v) => selected.value.includes(v.id) && !v.locked,
    );
    const before = clone(items),
        origin = { ...shift.value };
    const angle = (ev: PointerEvent) =>
        (Math.atan2(
            ev.clientY - box.top - box.height / 2,
            ev.clientX - box.left - box.width / 2,
        ) *
            180) /
        Math.PI;
    if (!isPan) emit('start');
    function move(ev: PointerEvent) {
        const mx = ev.clientX - event.clientX,
            my = ev.clientY - event.clientY;
        if (isPan) {
            shift.value = { x: origin.x + mx, y: origin.y + my };
            return;
        }
        const dx = mx / ratio.value,
            dy = my / ratio.value;
        guides.value = snap.value && !ev.altKey && mode === 'move';
        function align(v: number, n: number, max: number) {
            if (snap.value && !ev.altKey)
                v =
                    [0, (max - n) / 2, max - n].find(
                        (g) => Math.abs(g - v) < 5 / ratio.value,
                    ) ?? Math.round(v / 1000) * 1000;
            return Math.max(0, Math.round(Math.min(max - n, v)));
        }
        // Use the selection bounds for translation to keep relative positions intact.
        const left = Math.min(...before.map((v) => v.x)),
            top = Math.min(...before.map((v) => v.y));
        const width = Math.max(...before.map((v) => v.x + v.w)) - left;
        const height = Math.max(...before.map((v) => v.y + v.h)) - top;
        const moveX = align(left + dx, width, s.value.sw) - left,
            moveY = align(top + dy, height, s.value.sh) - top;
        items.forEach((v, i) => {
            const b = before[i]!;
            if (mode === 'rotate')
                v.angle = Math.round(
                    (b.angle + angle(ev) - angle(event)) % 360,
                );
            else if (mode === 'size') {
                const a = (b.angle * Math.PI) / 180;
                v.w = Math.max(
                    100,
                    Math.min(
                        s.value.sw - v.x,
                        Math.round(b.w + dx * Math.cos(a) + dy * Math.sin(a)),
                    ),
                );
                v.h = Math.max(
                    100,
                    Math.min(
                        s.value.sh - v.y,
                        Math.round(b.h + dy * Math.cos(a) - dx * Math.sin(a)),
                    ),
                );
            } else {
                v.x = b.x + moveX;
                v.y = b.y + moveY;
            }
        });
    }
    function end() {
        guides.value = false;
        target.removeEventListener('pointermove', move);
        if (!isPan) emit('end');
    }
    target.addEventListener('pointermove', move);
    target.addEventListener('lostpointercapture', end, { once: true });
}
</script>
<template>
    <div
        ref="area"
        class="studio-dots relative flex min-h-0 min-w-0 flex-1 touch-none items-center justify-center overflow-hidden bg-slate-100 pb-10 select-none"
        @pointerdown="start($event)"
        @wheel.ctrl.prevent="scale($event.deltaY < 0 ? 1.12 : 0.9)"
    >
        <div
            class="relative shrink-0 drop-shadow-md"
            :style="{
                width: s.sw * ratio + 'px',
                height: s.sh * ratio + 'px',
                transform: 'translate(' + shift.x + 'px,' + shift.y + 'px)',
            }"
        >
            <Artwork :design="design" :fields="fields" />
            <div
                v-if="guides"
                class="pointer-events-none absolute inset-0 z-10"
            >
                <div
                    class="absolute left-1/2 h-full border-l border-pink-400"
                ></div>
                <div
                    class="absolute top-1/2 w-full border-t border-pink-400"
                ></div>
            </div>
            <template v-for="e in design.elements" :key="e.id">
                <div
                    v-if="!e.hidden"
                    data-item
                    :style="{
                        left: e.x * ratio + 'px',
                        top: e.y * ratio + 'px',
                        width: e.w * ratio + 'px',
                        height: e.h * ratio + 'px',
                        transform: 'rotate(' + e.angle + 'deg)',
                    }"
                    class="absolute hover:outline hover:outline-teal-400"
                    :class="[
                        selected.includes(e.id)
                            ? 'outline-2 outline-primary'
                            : '',
                        e.locked ? 'pointer-events-none' : 'cursor-move',
                    ]"
                    @pointerdown.stop.prevent="start($event, e)"
                >
                    <template v-if="selected.includes(e.id) && !e.locked">
                        <button
                            :aria-label="t('sg.angle')"
                            class="absolute -top-8 left-1/2 grid size-6 pointer-coarse:size-8 pointer-coarse:-top-9 -translate-x-1/2 place-items-center rounded-full border bg-white text-primary"
                            @pointerdown.stop.prevent="
                                start($event, e, 'rotate')
                            "
                        >
                            <RotateCw :size="14" />
                        </button>
                        <button
                            :aria-label="t('sg.resize')"
                            class="absolute -right-2 -bottom-2 size-4 pointer-coarse:size-6 pointer-coarse:-bottom-3 pointer-coarse:-right-3 cursor-nwse-resize rounded border-2 border-white bg-primary"
                            @pointerdown.stop.prevent="start($event, e, 'size')"
                        ></button>
                    </template>
                </div>
            </template>
        </div>
        <div
            class="absolute bottom-4 flex items-center gap-1 rounded-xl border bg-white p-1 shadow-sm"
            @pointerdown.stop
        >
            <button
                class="tool"
                :aria-pressed="pan"
                :class="{ active: pan }"
                :aria-label="t('sg.pan')"
                @click="pan = !pan"
            >
                <Hand :size="16" />
            </button>
            <button
                class="tool"
                :aria-pressed="snap"
                :class="{ active: snap }"
                :aria-label="t('sg.snap')"
                @click="snap = !snap"
            >
                <Magnet :size="16" />
            </button>
            <button class="tool" aria-label="−" @click="scale(0.8)">
                <Minus :size="16" /></button
            ><button
                class="tool"
                title="100%"
                @click="
                    zoom = actual;
                    shift = { x: 0, y: 0 };
                "
            >
                {{ Math.round((100 * ratio) / actual) }}%
            </button>
            <button class="tool" aria-label="+" @click="scale(1.25)">
                <Plus :size="16" /></button
            ><button class="tool" :aria-label="t('sg.fit')" @click="fit">
                <Maximize :size="16" />
            </button>
        </div>
    </div>
</template>
