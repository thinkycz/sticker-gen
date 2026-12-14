<script setup lang="ts">
import { computed, ref, onMounted } from 'vue';
import { Link } from '@inertiajs/vue3';
import { Star, Plus, Search } from '@lucide/vue';
import { useI18n } from 'vue-i18n';
import AppLayout from '@/layouts/AppLayout.vue';
import PageHeader from '@/components/ui/PageHeader.vue';
import EmptyState from '@/components/ui/EmptyState.vue';
import Card from '@/components/ui/Card.vue';
import DropdownMenu from '@/components/ui/DropdownMenu.vue';
import DropdownMenuItem from '@/components/ui/DropdownMenuItem.vue';
import { useSharedProps } from '@/composables/useSharedProps';
import { showErrorToast } from '@/composables/useClientToast';
import { draft, links, library } from '@/sticker/library';
import { clone, type Saved } from '@/sticker/model';
import { samples } from '@/sticker/templates';
import Artwork from '@/sticker/Artwork.vue';
import { variables } from '@/sticker/batch';
const props = withDefaults(
    defineProps<{
        section?:
            | 'designs'
            | 'presets'
            | 'templates'
            | 'privacy-policy'
            | 'terms-of-service';
    }>(),
    { section: 'designs' },
);
import { useConfirmDialog } from '@/composables/useConfirmDialog';
import { formatDate } from '@/lib/date';
const { confirm } = useConfirmDialog();
const { user } = useSharedProps(),
    { t } = useI18n();
const presets = props.section === 'presets',
    legal = props.section.includes('-'),
    store = library(presets ? 'presets' : 'designs');
const rows = ref<Saved[]>([]),
    search = ref(''),
    starred = ref(false),
    guest = ref(false),
    busy = ref(false);
const filtered = computed(() =>
    rows.value.filter(
        ({ document: d }) =>
            (props.section !== 'templates' || d.template) &&
            (!starred.value || d.favourite) &&
            d.name.toLowerCase().includes(search.value.toLowerCase()),
    ),
);
async function load() {
    if (user.value && !legal) rows.value = await store.list();
}
onMounted(async () => {
    try {
        busy.value = true;
        await load();
        guest.value = !!(await draft());
    } catch {
        showErrorToast(t('sg.failed'));
    } finally {
        busy.value = false;
    }
});
async function action(row: Saved, op: string) {
    const d = clone(row.document);
    try {
        if (op === 'delete') {
            if (!(await confirm(t('sg.confirm'), { variant: 'danger' })))
                return;
            await store.remove(row.id);
        } else {
            if (op === 'rename') {
                const name = prompt(t('sg.name'), d.name)?.trim();
                if (!name) return;
                d.name = name;
            }
            if (op === 'copy')
                d.name = d.name.slice(0, 100) + ' · ' + t('sg.copy');
            if (op === 'template') d.template = !d.template;
            if (op === 'favourite') d.favourite = !d.favourite;
            await store.save(d, op === 'copy' ? undefined : row);
        }
        await load();
    } catch {
        showErrorToast(t('sg.failed'));
    }
}
const title = computed(() => t('sg.' + props.section));
</script>
<template>
    <AppLayout :title="title"
        ><div class="space-y-6">
            <PageHeader :title="title">
                <template v-if="!legal" #actions
                    ><Link class="action" :href="links.new"
                        ><Plus :size="16" />{{ t('sg.new') }}</Link
                    ></template
                ></PageHeader
            >
            <Card
                v-if="legal"
                class="max-w-3xl leading-7 whitespace-pre-line"
                >{{ t('sg.' + section + 'Text') }}</Card
            >
            <template v-else>
                <div
                    v-if="guest && user"
                    class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-teal-200 bg-teal-50 p-4 text-sm"
                >
                    {{ t('sg.local')
                    }}<Link href="/studio?claim=1" class="action">{{
                        t('sg.claim')
                    }}</Link>
                </div>
                <div
                    v-if="section !== 'designs'"
                    class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
                >
                    <Link
                        v-for="(d, i) in samples()"
                        :key="i"
                        :href="
                            '/studio?' +
                            (presets ? 'preset' : 'sample') +
                            '=' +
                            i
                        "
                        class="panel hover:border-primary"
                        ><div
                            class="flex h-36 items-center justify-center rounded-xl bg-slate-50"
                        >
                            <div
                                v-if="!presets"
                                class="h-24 max-w-[85%]"
                                :style="{
                                    aspectRatio: d.sheet.sw / d.sheet.sh,
                                }"
                            >
                                <Artwork
                                    :design="d"
                                    :fields="variables(d, {}, 0, 0)"
                                />
                            </div>
                            <div
                                v-else
                                class="grid h-32 aspect-[210/297] gap-0.5 border bg-white p-2"
                                :style="{
                                    gridTemplateColumns:
                                        'repeat(' + d.sheet.cols + ',1fr)',
                                }"
                            >
                                <span
                                    v-for="n in d.sheet.cols * d.sheet.rows"
                                    :key="n"
                                    class="bg-teal-100"
                                    :class="{
                                        'rounded-full':
                                            d.sheet.shape === 'circle',
                                    }"
                                />
                            </div>
                        </div>
                        <b>{{
                            presets ? d.name.split('•')[1] : d.name
                        }}</b></Link
                    >
                </div>
                <template v-if="user">
                    <div class="flex gap-2">
                        <label class="relative max-w-md flex-1"
                            ><Search
                                class="absolute top-3 left-3 text-slate-400"
                                :size="16" /><input
                                v-model="search"
                                class="control pl-9"
                                type="search"
                                :placeholder="t('sg.search')"
                        /></label>
                        <button
                            v-if="!presets"
                            class="minor"
                            :class="{ active: starred }"
                            @click="starred = !starred"
                        >
                            <Star :size="16" />{{ t('sg.favourite') }}
                        </button>
                    </div>
                    <p v-if="busy">{{ t('sg.loading') }}</p>
                    <EmptyState
                        v-else-if="!filtered.length"
                        :title="t('sg.empty')"
                        icon="inbox"
                    />
                    <div
                        v-else
                        class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
                    >
                        <Card
                            v-for="row in filtered"
                            :key="row.id"
                            class="!p-4"
                        >
                            <Link
                                :href="
                                    presets
                                        ? '/studio?layout=' + row.id
                                        : links.open(row.id)
                                "
                                class="block"
                            >
                                <div
                                    v-if="!presets"
                                    class="studio-dots flex h-44 items-center justify-center rounded-xl bg-slate-100"
                                >
                                    <div
                                        class="max-h-32 w-[80%] drop-shadow-sm"
                                        :style="{
                                            aspectRatio:
                                                row.document.sheet.sw /
                                                row.document.sheet.sh,
                                        }"
                                    >
                                        <Artwork
                                            :design="row.document"
                                            :fields="
                                                variables(
                                                    row.document,
                                                    {},
                                                    0,
                                                    0,
                                                )
                                            "
                                        />
                                    </div>
                                </div>
                                <h2 class="heading mt-3 truncate">
                                    {{ row.document.name }}
                                </h2></Link
                            >
                            <div class="flex items-center gap-2">
                                <span class="mr-auto text-xs text-slate-500"
                                    >{{ row.document.sheet.sw / 1000 }} ×
                                    {{ row.document.sheet.sh / 1000 }} mm ·
                                    {{
                                        formatDate(
                                            row.date.slice(0, 10),
                                            user.locale,
                                        )
                                    }}</span
                                >
                                <button
                                    v-if="!presets"
                                    class="tool"
                                    :aria-label="t('sg.favourite')"
                                    @click="action(row, 'favourite')"
                                >
                                    <Star
                                        :size="16"
                                        :fill="
                                            row.document.favourite
                                                ? '#fbbf24'
                                                : 'none'
                                        "
                                    />
                                </button>
                                <DropdownMenu :label="t('sg.actions')"
                                    ><DropdownMenuItem
                                        v-for="op in [
                                            'rename',
                                            'copy',
                                            ...(presets ? [] : ['template']),
                                            'delete',
                                        ]"
                                        :key="op"
                                        :tone="
                                            op === 'delete'
                                                ? 'danger'
                                                : 'default'
                                        "
                                        @select="action(row, op)"
                                        >{{
                                            op === 'template' &&
                                            row.document.template
                                                ? '✓ '
                                                : ''
                                        }}{{ t('sg.' + op) }}</DropdownMenuItem
                                    >
                                    <DropdownMenuItem
                                        v-if="!presets"
                                        :href="links.open(row.id) + '?print=1'"
                                        >{{ t('sg.print') }}</DropdownMenuItem
                                    ></DropdownMenu
                                >
                            </div></Card
                        >
                    </div></template
                >
            </template>
        </div></AppLayout
    >
</template>
