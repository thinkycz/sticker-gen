<script setup lang="ts">
import { computed, ref, onMounted, watch } from 'vue';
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
import Thumbnail from '@/sticker/Thumbnail.vue';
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
const examples = samples();
const rows = ref<Saved[]>([]),
    search = ref(''),
    starred = ref(false),
    guest = ref(false),
    busy = ref(false);
const more = ref(false),
    failed = ref(false);
let generation = 0,
    current = 0;
async function load(append = false) {
    if (!user.value || legal) return;
    const token = ++generation;
    busy.value = true;
    failed.value = false;
    const page = append ? current + 1 : 1;
    try {
        const result = await store.page(
            page,
            search.value.trim(),
            starred.value,
            props.section === 'templates',
        );
        if (token !== generation) return;
        current = page;
        rows.value = append ? [...rows.value, ...result.items] : result.items;
        more.value = result.more;
    } catch {
        if (token === generation) failed.value = true;
    } finally {
        if (token === generation) busy.value = false;
    }
}
watch([search, starred], (_, __, cleanup) => {
    generation++;
    busy.value = true;
    rows.value = [];
    more.value = false;
    const timer = setTimeout(() => void load(), 180);
    cleanup(() => clearTimeout(timer));
});
onMounted(async () => {
    void load();
    if (user.value && !legal) {
        try {
            guest.value = !!(await draft());
        } catch {
            showErrorToast(t('sg.failed'));
        }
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
                        v-for="(d, i) in examples"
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
                            <Thumbnail
                                :design="d"
                                :preset="presets"
                                :height="presets ? 8 : 6"
                            />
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
                                maxlength="120"
                                :aria-label="t('sg.search')"
                                class="control pl-9"
                                type="search"
                                :placeholder="t('sg.search')"
                        /></label>
                        <button
                            v-if="!presets"
                            class="minor"
                            :aria-pressed="starred"
                            :class="{ active: starred }"
                            @click="starred = !starred"
                        >
                            <Star :size="16" />{{ t('sg.favourite') }}
                        </button>
                    </div>
                    <div v-if="failed" role="alert">
                        {{ t('sg.failed') }}
                        <button class="minor" @click="load()">
                            {{ t('sg.retry') }}
                        </button>
                    </div>
                    <p v-else-if="busy && !rows.length" role="status">
                        {{ t('sg.loading') }}
                    </p>
                    <EmptyState
                        v-else-if="!rows.length"
                        :title="t('sg.empty')"
                        icon="inbox"
                    />
                    <div
                        v-else
                        class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
                    >
                        <Card v-for="row in rows" :key="row.id" class="!p-4">
                            <Link
                                :href="
                                    presets
                                        ? '/studio?layout=' + row.id
                                        : links.open(row.id)
                                "
                                class="block"
                            >
                                <div
                                    class="studio-dots flex h-44 items-center justify-center rounded-xl bg-slate-100"
                                >
                                    <Thumbnail
                                        :design="row.document"
                                        :preset="presets"
                                        :height="8"
                                    />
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
                    </div>
                    <button
                        v-if="more && !failed"
                        :disabled="busy"
                        class="minor mx-auto"
                        @click="load(true)"
                    >
                        {{ t(busy ? 'sg.loading' : 'sg.more') }}
                    </button></template
                >
            </template>
        </div></AppLayout
    >
</template>
