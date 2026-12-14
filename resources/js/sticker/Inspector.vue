<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { display, physical, type Item, type Unit } from './model';
const e = defineModel<Item>({ required: true });
defineProps<{ unit: Unit; fields: string[] }>();
const { t } = useI18n();
</script>
<template>
    <fieldset class="flex flex-col gap-3" :disabled="e.locked">
        <div class="grid grid-cols-2 gap-2">
            <label
                v-for="k in ['x', 'y', 'w', 'h'] as const"
                :key="k"
                class="field"
                >{{
                    k === 'x' || k === 'y' ? k.toUpperCase() : t('sg.' + k)
                }}
                ({{ unit }})<input
                    type="number"
                    step="any"
                    min="0"
                    class="control"
                    :value="display(e[k], unit)"
                    @change="
                        e[k] = Math.max(
                            k === 'w' || k === 'h' ? 100 : 0,
                            physical(
                                Number(
                                    ($event.target as HTMLInputElement).value,
                                ),
                                unit,
                            ),
                        )
                    "
            /></label>
            <label class="field"
                >{{ t('sg.angle') }} °<input
                    v-model.number="e.angle"
                    type="number"
                    class="control"
                    min="-360"
                    max="360"
            /></label>
        </div>
        <template v-if="e.type === 'text' || e.type === 'code'">
            <label class="field"
                >{{ t('sg.content')
                }}<textarea v-model="e.value" class="control" rows="3" />
            </label>
            <div class="flex flex-wrap gap-1">
                <button
                    v-for="f in [...fields, 'row', 'col', 'index', 'number']"
                    :key="f"
                    class="tool"
                    @click="e.value += '{' + f + '}'"
                >
                    {{ '{' + f + '}' }}
                </button>
            </div>
        </template>
        <template v-if="e.type === 'text'">
            <label class="field"
                >{{ t('sg.font')
                }}<select v-model="e.font" class="control">
                    <option
                        v-for="font in [
                            'Inter',
                            'Hanken Grotesk',
                            'Geist Mono',
                            'serif',
                        ]"
                        :key="font"
                    >
                        {{ font }}
                    </option>
                </select></label
            >
            <div class="grid grid-cols-2 gap-2">
                <label class="field"
                    >pt<input
                        v-model.number="e.size"
                        class="control"
                        type="number"
                        min="1"
                        max="400"
                /></label>
                <label class="field"
                    >{{ t('sg.weight')
                    }}<select v-model.number="e.weight" class="control">
                        <option v-for="n in [400, 600, 700, 800]" :key="n">
                            {{ n }}
                        </option>
                    </select></label
                >
                <label class="field"
                    >{{ t('sg.leading')
                    }}<input
                        v-model.number="e.leading"
                        class="control"
                        type="number"
                        step=".1"
                        min=".5"
                        max="4"
                /></label>
                <label class="field"
                    >{{ t('sg.color')
                    }}<input v-model="e.color" type="color" class="w-full"
                /></label>
            </div>
            <select
                v-model="e.align"
                :aria-label="t('sg.align')"
                class="control"
            >
                <option
                    v-for="a in ['start', 'middle', 'end']"
                    :key="a"
                    :value="a"
                >
                    {{ t('sg.' + a + 'Align') }}
                </option>
            </select>
        </template>
        <template v-else-if="e.type === 'code'"
            ><select
                v-model="e.format"
                class="control"
                :aria-label="t('sg.format')"
            >
                <option
                    v-for="(label, k) in {
                        code128: 'Code 128',
                        ean13: 'EAN-13',
                        ean8: 'EAN-8',
                        upca: 'UPC-A',
                        qrcode: 'QR',
                    }"
                    :key="k"
                    :value="k"
                >
                    {{ label }}
                </option></select
            ><label
                ><input v-model="e.caption" type="checkbox" />
                {{ t('sg.caption') }}</label
            ></template
        >
        <template v-else-if="e.type === 'image'"
            ><label
                ><input v-model="e.contain" type="checkbox" />
                {{ t('sg.contain') }}</label
            ><label class="field"
                >{{ t('sg.opacity')
                }}<input
                    v-model.number="e.opacity"
                    type="range"
                    min="0"
                    max="1"
                    step=".01" /></label
        ></template>
        <template v-else>
            <label
                ><input v-model="e.outline" type="checkbox" />
                {{ t('sg.outline') }}</label
            >
            <label class="field"
                >{{ t('sg.fill')
                }}<input v-model="e.fill" type="color" /></label
            ><label class="field"
                >{{ t('sg.stroke') }}<input v-model="e.stroke" type="color"
            /></label>
            <label class="field"
                >{{ t('sg.stroke') }} (mm)<input
                    type="number"
                    class="control"
                    step=".1"
                    min="0"
                    :value="e.width / 1000"
                    @change="
                        e.width = physical(
                            Number(($event.target as HTMLInputElement).value),
                            'mm',
                        )
                    "
            /></label>
        </template>
    </fieldset>
</template>
