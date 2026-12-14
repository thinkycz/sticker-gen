<script setup lang="ts">
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import {
    Type,
    Barcode,
    Image,
    Square,
    Circle,
    Minus,
    Eye,
    EyeOff,
    Lock,
    Unlock,
    ArrowUp,
    ArrowDown,
    Copy,
    Trash2,
} from '@lucide/vue';
import { useSharedProps } from '@/composables/useSharedProps';
import { showErrorToast } from '@/composables/useClientToast';
import { upload } from './library';
import { item, type Design, type Item } from './model';
const props = defineProps<{ doc: Design; open: boolean }>();
const selected = defineModel<string[]>({ required: true });
const emit = defineEmits<{
    insert: [Item];
    toggle: [Item, 'locked' | 'hidden'];
    order: [number];
    duplicate: [];
    remove: [];
}>();
const { user } = useSharedProps();
const { t } = useI18n();
const file = ref<HTMLInputElement>();
const tools = {
    text: Type,
    code: Barcode,
    image: Image,
    box: Square,
    ellipse: Circle,
    line: Minus,
};
function add(type: Item['type'], asset?: number | string) {
    if (props.doc.elements.length >= 100)
        return showErrorToast(t('sg.limitItems'));
    if (type === 'image' && !asset) {
        file.value?.click();
        return;
    }
    const e = item(type, props.doc.sheet, t('sg.label'));
    if (e.type === 'image' && asset) e.asset = asset;
    emit('insert', e);
}
async function pick(event: Event) {
    const input = event.target as HTMLInputElement,
        f = input.files?.[0];
    input.value = '';
    if (!f) return;
    try {
        if (
            f.size > 2097152 ||
            !['image/png', 'image/jpeg', 'image/webp'].includes(f.type)
        )
            throw Error();
        const img = await createImageBitmap(f);
        const tooLarge = img.width > 4096 || img.height > 4096;
        img.close();
        if (tooLarge) throw Error();
        if (user.value) add('image', await upload(f));
        else {
            const reader = new FileReader();
            reader.onerror = () => showErrorToast(t('sg.imageError'));
            reader.onload = () => add('image', String(reader.result));
            reader.readAsDataURL(f);
        }
    } catch {
        showErrorToast(t('sg.imageError'));
    }
}
</script>
<template>
    <aside
        class="w-52 shrink-0 space-y-4 overflow-auto border-r bg-white p-3 max-xl:absolute max-xl:inset-y-0 max-xl:z-20"
        :class="{ 'max-xl:hidden': !open }"
    >
        <div class="grid grid-cols-2 gap-2">
            <button
                v-for="(icon, k) in tools"
                :key="k"
                class="tool flex-col py-3"
                @click="add(k)"
            >
                <component :is="icon" class="text-primary" :size="19" />{{
                    t('sg.' + k)
                }}
            </button>
        </div>
        <input
            ref="file"
            type="file"
            hidden
            accept="image/png,image/jpeg,image/webp"
            @change="pick"
        />
        <h2 class="heading">{{ t('sg.layers') }}</h2>
        <div class="space-y-1">
            <div
                v-for="e in [...doc.elements].reverse()"
                :key="e.id"
                class="flex items-center gap-1 rounded-lg p-1 text-xs"
                :class="selected.includes(e.id) ? 'bg-teal-100' : 'bg-slate-50'"
            >
                <button
                    class="flex-1 truncate p-1 text-left"
                    @click="
                        selected = $event.shiftKey
                            ? [...new Set([...selected, e.id])]
                            : [e.id]
                    "
                >
                    {{ 'value' in e ? e.value : t('sg.' + e.type) }}
                </button>
                <button
                    class="min-h-6 min-w-6 p-1 pointer-coarse:size-8"
                    :aria-pressed="e.locked"
                    :title="t('sg.lock')"
                    @click="emit('toggle', e, 'locked')"
                >
                    <component :is="e.locked ? Lock : Unlock" :size="14" />
                </button>
                <button
                    class="min-h-6 min-w-6 p-1 pointer-coarse:size-8"
                    :aria-pressed="e.hidden"
                    :title="t('sg.hide')"
                    @click="emit('toggle', e, 'hidden')"
                >
                    <component :is="e.hidden ? EyeOff : Eye" :size="14" />
                </button>
            </div>
        </div>
        <div v-if="selected.length" class="flex gap-1">
            <button class="tool" :title="t('sg.up')" @click="emit('order', 1)">
                <ArrowUp :size="16" /></button
            ><button
                class="tool"
                :title="t('sg.down')"
                @click="emit('order', -1)"
            >
                <ArrowDown :size="16" /></button
            ><button
                class="tool"
                :title="t('sg.copy')"
                @click="emit('duplicate')"
            >
                <Copy :size="16" /></button
            ><button
                class="tool text-red-600"
                :title="t('sg.delete')"
                @click="emit('remove')"
            >
                <Trash2 :size="16" />
            </button>
        </div>
    </aside>
</template>
