import { onMounted, onBeforeUnmount, ref, watch } from 'vue';
import { router } from '@inertiajs/vue3';
import { useI18n } from 'vue-i18n';
import { useSharedProps } from '@/composables/useSharedProps';
import { showErrorToast } from '@/composables/useClientToast';
import { blank, clone, type Design, type Saved } from './model';
import { history } from './history';
import { samples } from './templates';
import {
    library,
    links,
    draft,
    saveDraft,
    cloudCopy,
    discard,
} from './library';
export function useDocument(record?: Saved | null) {
    const { t } = useI18n(),
        { user } = useSharedProps();
    const doc = ref<Design>(
        record
            ? clone(record.document)
            : blank(t('sg.untitled'), user.value?.unit),
    );
    const identity = ref<Pick<Saved, 'revision' | 'id'> | undefined>(
        record ?? undefined,
    );
    const status = ref(''),
        ready = ref(false),
        stack = history(),
        params = new URLSearchParams(location.search);
    let before: Design | undefined,
        timer: number | undefined,
        last = '',
        inFlight: Promise<void> | undefined;
    let disposed = false;
    function start() {
        before ??= clone(doc.value);
    }
    function end() {
        if (before && JSON.stringify(doc.value) !== JSON.stringify(before))
            stack.push(before);
        before = undefined;
        schedule();
    }
    function change(fn: () => void) {
        start();
        fn();
        end();
    }
    function undo(redo = false) {
        end();
        doc.value = stack.move(doc.value, redo);
    }
    function dirty() {
        return ready.value && JSON.stringify(doc.value) !== last;
    }
    function schedule() {
        clearTimeout(timer);
        if (disposed) return;
        if (!dirty()) {
            if (status.value === 'pending')
                status.value = user.value ? 'saved' : 'local';
            return;
        }
        status.value = 'pending';
        timer = window.setTimeout(() => void save(), 700);
    }
    watch(doc, schedule, { deep: true });
    async function persist(copy: boolean) {
        const snapshot = clone(doc.value);
        if (copy)
            snapshot.name = snapshot.name.slice(0, 100) + ' · ' + t('sg.copy');
        status.value = 'saving';
        try {
            if (user.value) {
                const key = await library('designs').save(
                    snapshot,
                    copy ? undefined : identity.value,
                );
                if (disposed) return;
                identity.value = key;
                if (copy) doc.value.name = snapshot.name;
                router.replace({
                    url: links.open(key.id),
                    preserveState: true,
                    props: (prev) => ({
                        ...prev,
                        record: { ...key, document: snapshot },
                    }),
                });
            } else await saveDraft(snapshot);
            last = JSON.stringify(snapshot);
            status.value = user.value ? 'saved' : 'local';
            if (dirty()) schedule();
        } catch (e) {
            status.value = e instanceof Error ? e.message : 'failed';
            if (status.value !== 'conflict') status.value = 'failed';
            showErrorToast(t('sg.' + status.value));
        }
    }
    async function save(copy = false) {
        clearTimeout(timer);
        while (inFlight) await inFlight;
        if (!ready.value || (!copy && !dirty() && identity.value)) return;
        inFlight = persist(copy);
        await inFlight;
        inFlight = undefined;
    }
    function protect(e: BeforeUnloadEvent) {
        if (dirty()) e.preventDefault();
    }
    const stop = router.on('before', () => {
        if (dirty() && !confirm(t('sg.leave'))) return false;
    });
    onBeforeUnmount(() => {
        disposed = true;
        clearTimeout(timer);
        stop();
        removeEventListener('beforeunload', protect);
    });
    onMounted(async () => {
        addEventListener('beforeunload', protect);
        try {
            if (!record) {
                const cached =
                    !user.value || params.has('claim')
                        ? await draft()
                        : undefined;
                const example =
                    samples()[
                        Number(
                            params.get('sample') ?? params.get('preset') ?? -1,
                        )
                    ];
                if (
                    !user.value &&
                    cached &&
                    (example || params.has('new')) &&
                    !confirm(t('sg.replace'))
                )
                    doc.value = cached;
                else if (example) {
                    doc.value = example;
                    if (params.has('preset')) doc.value.elements = [];
                } else if (params.has('layout') && user.value) {
                    const preset = (await library('presets').list()).find(
                        (row) => row.id === Number(params.get('layout')),
                    );
                    if (preset) doc.value = clone(preset.document);
                } else if (cached && params.has('claim') && user.value)
                    doc.value = await cloudCopy(cached);
                else if (!user.value && !params.has('new') && cached)
                    doc.value = cached;
            }
            last = JSON.stringify(doc.value);
            ready.value = true;
            if (!record && (params.has('claim') || !user.value)) {
                last = '';
                await save();
                if (identity.value && params.has('claim')) await discard();
                if (!user.value && params.size)
                    router.replace({ url: links.draft, preserveState: true });
            }
        } catch {
            status.value = 'failed';
            showErrorToast(t('sg.failed'));
        }
    });
    return { doc, identity, status, ready, start, end, change, undo, save };
}
