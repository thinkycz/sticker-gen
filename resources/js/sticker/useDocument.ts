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
    let claimed: Design | undefined;
    function start() {
        before ??= clone(doc.value);
    }
    function end() {
        if (before && JSON.stringify(doc.value) !== JSON.stringify(before))
            stack.push(before);
        before = undefined;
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
        if (disposed || ['conflict', 'expired'].includes(status.value)) return;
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
        const originalName = snapshot.name;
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
                if (copy && doc.value.name === originalName)
                    doc.value.name = snapshot.name;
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
            if (claimed && identity.value) {
                const completed = claimed;
                claimed = undefined;
                await discard(completed).catch(() =>
                    showErrorToast(t('sg.cleanup')),
                );
            }
        } catch (e) {
            status.value = e instanceof Error ? e.message : 'failed';
            if (!['conflict', 'expired'].includes(status.value))
                status.value = 'failed';
        }
    }
    async function save(copy = false) {
        clearTimeout(timer);
        while (inFlight) await inFlight;
        if (disposed || !ready.value || (!copy && !dirty() && identity.value))
            return;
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
                    const preset = await library('presets').find(
                        Number(params.get('layout')),
                    );
                    if (!preset) throw Error('missing');
                    doc.value = clone(preset.document);
                } else if (params.has('claim') && user.value) {
                    if (!cached) {
                        router.visit(links.designs, { replace: true });
                        return;
                    }
                    claimed = cached;
                    doc.value = await cloudCopy(cached);
                } else if (!user.value && !params.has('new') && cached)
                    doc.value = cached;
            }
            last = JSON.stringify(doc.value);
            ready.value = true;
            if (!record && (params.has('claim') || !user.value)) {
                last = '';
                await save();

                if (!user.value && params.size)
                    router.replace({ url: links.draft, preserveState: true });
            }
        } catch {
            status.value = 'failed';
        }
    });
    return { doc, identity, status, ready, start, end, change, undo, save };
}
