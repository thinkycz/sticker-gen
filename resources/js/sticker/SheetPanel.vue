<script setup lang="ts">
import { ref, computed } from 'vue';
import { useI18n } from 'vue-i18n';
import {
    blank,
    clone,
    display,
    physical,
    fit,
    free,
    maximum,
    valid,
    slot,
    papers,
    outside,
    type Design,
} from './model';
import { library } from './library';
import { useSharedProps } from '@/composables/useSharedProps';
import { showErrorToast, showSuccessToast } from '@/composables/useClientToast';
const props = defineProps<{ design: Design }>(),
    emit = defineEmits<{ apply: [Design['sheet']] }>();
const s = ref(clone(props.design.sheet)),
    { t } = useI18n(),
    { user } = useSharedProps();
const keys = [
    'w',
    'h',
    'left',
    'right',
    'top',
    'bottom',
    'gx',
    'gy',
    'cols',
    'rows',
    'sw',
    'sh',
] as const;
const paper = computed(
    () =>
        Object.keys(papers).find(
            (k) =>
                papers[k]!.includes(s.value.w) &&
                papers[k]!.includes(s.value.h) &&
                s.value.w !== s.value.h,
        ) ?? 'custom',
);
function choose(e: Event) {
    const k = (e.target as HTMLSelectElement).value,
        p = papers[k];
    if (p) {
        [s.value.w, s.value.h] = p;
        s.value.unit = ['Letter', 'Legal'].includes(k) ? 'in' : 'mm';
        fit(s.value);
    }
}
function change(k: (typeof keys)[number], event: Event) {
    const v = Number((event.target as HTMLInputElement).value);
    s.value[k] = ['cols', 'rows'].includes(k) ? v : physical(v, s.value.unit);
    fit(s.value);
}
const title = ref('');
async function preset() {
    const name = title.value.trim();
    if (!name) return;
    try {
        await library('presets').save({ ...blank(name), sheet: s.value });
        showSuccessToast(t('sg.saved'));
    } catch {
        showErrorToast(t('sg.failed'));
    }
}
function apply() {
    if (
        props.design.elements.some((e) => outside(e, s.value)) &&
        !confirm(t('sg.overflow'))
    )
        return;
    emit('apply', s.value);
}
</script>
<template>
    <div class="grid gap-5 sm:grid-cols-2">
        <div class="grid grid-cols-2 gap-3">
            <label class="field"
                >{{ t('sg.paper')
                }}<select class="control" :value="paper" @change="choose">
                    <option v-for="(_, k) in papers" :key="k">{{ k }}</option>
                    <option value="custom">{{ t('sg.custom') }}</option>
                </select></label
            >
            <label class="field"
                >{{ t('sg.unit')
                }}<select v-model="s.unit" class="control">
                    <option>mm</option>
                    <option>in</option>
                </select></label
            >
            <button
                class="minor col-span-2"
                @click="
                    [s.w, s.h] = [s.h, s.w];
                    fit(s);
                "
            >
                {{ t('sg.rotatePaper') }}
            </button>
            <label class="field"
                >{{ t('sg.shape')
                }}<select v-model="s.shape" class="control" @change="fit(s)">
                    <option
                        v-for="k in ['rect', 'round', 'circle']"
                        :key="k"
                        :value="k"
                    >
                        {{ t('sg.' + k) }}
                    </option>
                </select></label
            >
            <label class="field"
                >{{ t('sg.mode')
                }}<select v-model="s.mode" class="control" @change="fit(s)">
                    <option v-for="k in ['fixed', 'auto']" :key="k" :value="k">
                        {{ t('sg.' + k) }}
                    </option>
                </select></label
            >
            <label v-for="k in keys" :key="k" class="field"
                >{{ t('sg.' + k)
                }}<input
                    class="control disabled:bg-slate-100"
                    :disabled="
                        (s.mode === 'auto' && ['sw', 'sh'].includes(k)) ||
                        (s.shape === 'circle' && k === 'sh')
                    "
                    type="number"
                    step="any"
                    :value="
                        ['cols', 'rows'].includes(k)
                            ? s[k]
                            : display(s[k], s.unit)
                    "
                    @input="change(k, $event)"
            /></label>
            <button class="minor col-span-2" @click="maximum(s)">
                {{ t('sg.maximum') }}
            </button>
        </div>
        <div class="flex flex-col gap-3 text-sm">
            <template v-if="valid(s)"
                ><svg
                    :viewBox="'0 0 ' + s.w + ' ' + s.h"
                    class="mx-auto max-h-80 max-w-full border bg-white shadow-sm"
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
                                  ? s.sh * 0.15
                                  : 0
                        "
                        fill="#ccfbf1"
                        stroke="#0f766e"
                        stroke-width="250"
                    />
                </svg>
                <b>{{ s.rows * s.cols }} {{ t('sg.labels') }}</b>
                <p>
                    {{ t('sg.unused') }}
                    {{
                        free(s)
                            .map((v) => display(v, s.unit))
                            .join(' × ')
                    }}
                    {{ s.unit }}
                </p></template
            >
            <p v-else class="text-red-700">{{ t('sg.invalidGrid') }}</p>
            <label v-if="user" class="field mt-auto"
                >{{ t('sg.presetName')
                }}<input v-model="title" class="control" maxlength="120"
            /></label>
            <button
                v-if="user"
                class="minor"
                :disabled="!valid(s) || !title.trim()"
                @click="preset"
            >
                {{ t('sg.savePreset') }}</button><button
                class="action"
                :disabled="!valid(s)"
                @click="apply"
            >
                {{ t('sg.apply') }}
            </button>
        </div>
    </div>
</template>
