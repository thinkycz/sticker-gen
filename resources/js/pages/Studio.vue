<script setup lang="ts">
import { ref, computed } from 'vue';
import { useI18n } from 'vue-i18n';
import {
    Undo2,
    Redo2,
    Copy,
    X,
    Save,
    Printer,
    Grid2x2,
    Table2,
    History,
    Layers,
    SlidersHorizontal,
} from '@lucide/vue';
import { useSharedProps } from '@/composables/useSharedProps';
import { showErrorToast } from '@/composables/useClientToast';
import ModalOverlay from '@/components/ui/ModalOverlay.vue';
import AppLayout from '@/layouts/AppLayout.vue';
import LayerPanel from '@/sticker/LayerPanel.vue';
import { useEditing } from '@/sticker/useEditing';
import Canvas from '@/sticker/Canvas.vue';
import Inspector from '@/sticker/Inspector.vue';
import SheetPanel from '@/sticker/SheetPanel.vue';
import BatchPanel from '@/sticker/BatchPanel.vue';
import PrintView from '@/sticker/PrintView.vue';
import { useDocument } from '@/sticker/useDocument';
import { clone, display, type Saved } from '@/sticker/model';
import { variables, type Row } from '@/sticker/batch';
import { links, request } from '@/sticker/library';
function reload() {
    window.location.reload();
}
function register() {
    location.assign('/register');
}
const props = defineProps<{ record?: Saved | null }>();
const { t } = useI18n(),
    { user } = useSharedProps();
const documentState = useDocument(props.record);
const { doc, identity, status, ready, start, end, change, undo, save } =
    documentState;
const dialog = ref(''),
    drawer = ref(''),
    rows = ref<Row[]>([]),
    index = ref(0),
    versions = ref<Saved[]>([]);
const printing = ref(new URLSearchParams(location.search).has('print'));
const fields = computed(() =>
    variables(
        doc.value,
        rows.value[index.value] ?? {},
        index.value,
        index.value % (doc.value.sheet.cols * doc.value.sheet.rows),
    ),
);
const { selected, current, active, insert, remove, paste, align, order } =
    useEditing(
        documentState,
        computed(() => !dialog.value && !printing.value && ready.value),
        drawer,
    );
async function preview() {
    end();
    await save();
    if (!['local', 'saved'].includes(status.value) && status.value) return;
    printing.value = true;
    drawer.value = '';
}
function focusTrigger(event: MouseEvent) {
    if (event.currentTarget instanceof HTMLElement) event.currentTarget.focus();
}
async function recent(event: MouseEvent) {
    focusTrigger(event);
    if (!identity.value) return;
    try {
        versions.value = await request<Saved[]>(
            links.versions(identity.value.id),
        );
        dialog.value = 'versions';
    } catch {
        showErrorToast(t('sg.failed'));
    }
}
</script>
<template>
    <AppLayout :title="doc.name" full-bleed>
        <p v-if="!ready" class="m-auto max-w-sm text-center" role="status">
            {{ t('sg.' + (status || 'loading')) }}
            <button
                v-if="status === 'failed'"
                class="action mt-3"
                @click="reload"
            >
                {{ t('sg.retry') }}
            </button>
        </p>
        <PrintView
            v-else-if="printing"
            :design="doc"
            :rows="rows"
            @close="printing = false"
        />
        <div
            v-else
            class="flex min-h-0 min-w-0 flex-1 flex-col"
            @focusin="
                ($event.target as HTMLElement).matches(
                    'input,textarea,select',
                ) && start()
            "
            @focusout="end"
        >
            <header
                class="flex flex-wrap items-center gap-1.5 border-b bg-white p-2"
            >
                <input
                    v-model="doc.name"
                    class="control w-32 grow font-semibold"
                    :aria-label="t('sg.name')"
                    maxlength="120"
                />
                <span
                    role="status"
                    class="text-xs"
                    :class="
                        ['failed', 'conflict', 'expired'].includes(status)
                            ? 'text-red-700'
                            : 'text-slate-500'
                    "
                    >{{ status ? t('sg.' + status) : '' }}</span
                >
                <a
                    v-if="status === 'expired'"
                    class="minor"
                    :href="links.login"
                    target="_blank"
                    rel="noopener"
                    >{{ t('auth.login.title') }}</a
                >
                <button class="tool" :title="t('sg.undo')" @click="undo()">
                    <Undo2 :size="16" />
                </button>
                <button class="tool" :title="t('sg.redo')" @click="undo(true)">
                    <Redo2 :size="16" />
                </button>
                <div class="flex items-center gap-1.5 max-sm:w-full">
                    <button
                        class="minor max-sm:px-2"
                        @click="
                            focusTrigger($event);
                            dialog = 'sheet';
                        "
                    >
                        <Grid2x2 :size="16" /><span class="max-sm:sr-only">{{
                            t('sg.sheet')
                        }}</span>
                    </button>
                    <button
                        class="minor max-sm:px-2"
                        @click="
                            focusTrigger($event);
                            dialog = 'batch';
                        "
                    >
                        <Table2 :size="16" /><span class="max-sm:sr-only">{{
                            t('sg.batch')
                        }}</span>
                    </button>
                    <button
                        v-if="identity"
                        class="tool"
                        :title="t('sg.versions')"
                        @click="recent"
                    >
                        <History :size="16" />
                    </button>
                    <button class="minor" @click="save()">
                        <Save :size="16" /><span class="max-sm:sr-only">{{
                            ['failed', 'expired'].includes(status)
                                ? t('sg.retry')
                                : t('sg.save')
                        }}</span>
                    </button>
                    <button
                        v-if="user"
                        :class="status === 'conflict' ? 'action' : 'tool'"
                        :title="t('sg.copy')"
                        @click="save(true)"
                    >
                        <Copy :size="16" /><span v-if="status === 'conflict'">{{
                            t('sg.copy')
                        }}</span>
                    </button>
                    <button class="action max-sm:ml-auto" @click="preview">
                        <Printer :size="16" /><span class="max-sm:sr-only">{{
                            t('sg.preview')
                        }}</span>
                    </button>
                </div>
            </header>
            <div
                class="flex items-center justify-between gap-2 border-b bg-white px-3 py-1 text-xs xl:hidden"
            >
                <button class="tool" @click="drawer = 'tools'">
                    <Layers :size="14" />{{ t('sg.layers') }}
                </button>
                <button class="tool" @click="drawer = 'inspector'">
                    <SlidersHorizontal :size="14" />{{ t('sg.properties') }}
                </button>
            </div>
            <div class="relative flex min-h-0 flex-1">
                <button
                    v-if="drawer"
                    class="absolute inset-0 z-10 bg-black/20 xl:hidden"
                    :aria-label="t('common.cancel')"
                    @click="drawer = ''"
                ></button>
                <LayerPanel
                    :doc="doc"
                    v-model="selected"
                    :open="drawer === 'tools'"
                    @insert="insert"
                    @order="order"
                    @toggle="(e, k) => change(() => (e[k] = !e[k]))"
                    @remove="remove"
                    @duplicate="paste(active)"
                />

                <div class="flex min-w-0 flex-1 flex-col">
                    <div
                        class="flex flex-wrap items-center justify-center gap-3 bg-white p-2 text-xs text-slate-600"
                    >
                        <span
                            >{{ display(doc.sheet.sw, doc.sheet.unit) }} ×
                            {{ display(doc.sheet.sh, doc.sheet.unit) }}
                            {{ doc.sheet.unit }} ·
                            {{ doc.sheet.cols * doc.sheet.rows }}
                            {{ t('sg.labels') }}</span
                        >
                        <label v-if="rows.length"
                            >{{ t('sg.record') }}
                            <input
                                type="number"
                                class="w-16 border"
                                min="1"
                                :max="rows.length"
                                :value="index + 1"
                                @change="
                                    index = Math.min(
                                        rows.length - 1,
                                        Math.max(
                                            0,
                                            Number(
                                                (
                                                    $event.target as HTMLInputElement
                                                ).value,
                                            ) - 1,
                                        ),
                                    )
                                "
                            />
                            / {{ rows.length }}</label
                        >
                        <button
                            v-if="!user"
                            class="font-semibold text-primary"
                            @click.prevent="
                                save().then(() => {
                                    if (status === 'local') register();
                                })
                            "
                        >
                            {{ t('sg.claim') }}
                        </button>
                    </div>
                    <Canvas
                        v-model="selected"
                        :design="doc"
                        :fields="fields"
                        @start="start"
                        @end="end"
                    />
                </div>
                <aside
                    class="w-64 shrink-0 space-y-4 overflow-auto border-l bg-white p-4 text-sm max-xl:absolute max-xl:inset-y-0 max-xl:right-0 max-xl:z-20"
                    :class="{ 'max-xl:hidden': drawer !== 'inspector' }"
                >
                    <h2 class="heading">{{ t('sg.properties') }}</h2>
                    <template v-if="current">
                        <div
                            v-for="axis in ['x', 'y'] as const"
                            :key="axis"
                            class="flex gap-1"
                        >
                            <button
                                v-for="(a, i) in [
                                    'startAlign',
                                    'middleAlign',
                                    'endAlign',
                                    'distribute',
                                ]"
                                :key="a"
                                class="tool grow"
                                :title="t('sg.' + a) + ' ' + axis"
                                @click="align(axis, [0, 0.5, 1, 2][i]!)"
                            >
                                {{
                                    (axis === 'x'
                                        ? ['←', '↔', '→', '⋮⋮⋮']
                                        : ['↑', '↕', '↓', '☰'])[i]
                                }}
                            </button>
                        </div>
                        <Inspector
                            :key="current.id"
                            :model-value="current"
                            :fields="Object.keys(rows[0] ?? {})"
                            :unit="doc.sheet.unit"
                        />
                    </template>
                    <p v-else class="text-slate-500">{{ t('sg.select') }}</p>
                    <details>
                        <summary class="cursor-pointer font-semibold">
                            {{ t('sg.numbering') }}
                        </summary>
                        <label class="field mt-3"
                            >{{ t('sg.from')
                            }}<input
                                v-model.number="doc.start"
                                class="control"
                                type="number"
                                min="0" /></label
                        ><label class="field mt-3"
                            >{{ t('sg.step')
                            }}<input
                                v-model.number="doc.step"
                                class="control"
                                type="number"
                                min="1"
                        /></label>
                    </details>
                </aside>
            </div>
        </div>
        <ModalOverlay
            :open="!!dialog"
            panel-class="!max-w-3xl"
            labelled-by="panel-title"
            @close="dialog = ''"
        >
            <div class="mb-4 flex items-center justify-between">
                <h2 id="panel-title" class="heading">
                    {{ dialog ? t('sg.' + dialog) : '' }}
                </h2>
                <button
                    class="tool"
                    :aria-label="t('common.cancel')"
                    @click="dialog = ''"
                >
                    <X :size="18" />
                </button>
            </div>
            <SheetPanel
                v-if="dialog === 'sheet'"
                :design="doc"
                @apply="
                    (s) => {
                        change(() => (doc.sheet = s));
                        dialog = '';
                    }
                "
            />
            <BatchPanel
                v-if="dialog === 'batch'"
                @apply="
                    (r) => {
                        rows = r;
                        index = 0;
                        dialog = '';
                    }
                "
            />
            <template v-if="dialog === 'versions'"
                ><p v-if="!versions.length">{{ t('sg.empty') }}</p>
                <button
                    v-for="v in versions"
                    :key="v.id"
                    class="minor mb-2 w-full"
                    @click="
                        change(() => (doc = clone(v.document)));
                        selected = [];
                        dialog = '';
                    "
                >
                    #{{ v.revision }} · {{ v.date }} · {{ v.document.name }}
                </button></template
            >
        </ModalOverlay>
    </AppLayout>
</template>
