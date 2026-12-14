import { computed, ref, onMounted, onUnmounted, type Ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { showErrorToast } from '@/composables/useClientToast';
import { clone, type Item } from './model';
import type { useDocument } from './useDocument';
export function useEditing(
    { doc, change, save, undo }: ReturnType<typeof useDocument>,
    enabled: Ref<boolean>,
    drawer: Ref<string>,
) {
    const { t } = useI18n();
    const selected = ref<string[]>([]);
    function insert(e: Item) {
        change(() => doc.value.elements.push(e));
        selected.value = [e.id];
        drawer.value = '';
    }
    const active = computed(() =>
        doc.value.elements.filter((e) => selected.value.includes(e.id)),
    );
    const current = computed(() => active.value.at(-1));
    function remove() {
        change(() => {
            doc.value.elements = doc.value.elements.filter(
                (e) => !active.value.includes(e) || e.locked,
            );
            selected.value = [];
        });
    }
    let clipboard: Item[] = [];
    function paste(list: Item[]) {
        if (list.length + doc.value.elements.length > 100)
            return showErrorToast(t('sg.limitItems'));
        const copies = clone(list).map((e) => ({
            ...e,
            id: crypto.randomUUID(),
            x: Math.max(0, Math.min(doc.value.sheet.sw - e.w, e.x + 1000)),
            y: Math.max(0, Math.min(doc.value.sheet.sh - e.h, e.y + 1000)),
            locked: false,
        }));
        change(() => doc.value.elements.push(...copies));
        selected.value = copies.map((e) => e.id);
    }
    function order(offset: number) {
        const e = current.value;
        if (!e || e.locked) return;
        const list = doc.value.elements,
            i = list.indexOf(e);
        change(() => {
            list.splice(i, 1);
            list.splice(Math.max(0, i + offset), 0, e);
        });
    }
    function align(key: 'x' | 'y', mode: number) {
        const list = active.value
                .filter((e) => !e.locked)
                .sort((a, b) => a[key] - b[key]),
            size = key === 'x' ? 'w' : 'h';
        const max = key === 'x' ? doc.value.sheet.sw : doc.value.sheet.sh;
        if (!list.length) return;
        const gap =
            (max - list.reduce((total, e) => total + e[size], 0)) /
            Math.max(1, list.length - 1);
        let cursor = 0;
        change(() => {
            for (const e of list) {
                e[key] = Math.max(
                    0,
                    Math.round(mode === 2 ? cursor : (max - e[size]) * mode),
                );
                cursor += e[size] + gap;
            }
        });
    }
    function hotkey(e: KeyboardEvent) {
        if (!enabled.value || e.isComposing) return;
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
            e.preventDefault();
            void save();
            return;
        }
        if (e.key === 'Escape' && drawer.value) {
            drawer.value = '';
            return;
        }
        if ((e.target as HTMLElement).closest('input,textarea,select')) return;
        const cmd = e.metaKey || e.ctrlKey,
            k = e.key.toLowerCase();
        if (cmd && k === 'z') undo(e.shiftKey);
        else if (cmd && k === 'c') clipboard = clone(active.value);
        else if (cmd && k === 'v') paste(clipboard);
        else if (cmd && k === 'd') paste(active.value);
        else if (cmd && k === 'a')
            selected.value = doc.value.elements.map((v) => v.id);
        else if (k === 'delete' || k === 'backspace') remove();
        else if (k === 'escape') {
            selected.value = [];
            drawer.value = '';
        } else if (k.startsWith('arrow'))
            change(() => {
                for (const v of active.value.filter((v) => !v.locked)) {
                    const x = ['arrowright', 'arrowleft'].includes(k),
                        axis = x ? 'x' : 'y';
                    v[axis] = Math.max(
                        0,
                        Math.min(
                            x
                                ? doc.value.sheet.sw - v.w
                                : doc.value.sheet.sh - v.h,
                            v[axis] +
                                (['arrowleft', 'arrowup'].includes(k)
                                    ? -1
                                    : 1) *
                                    (e.shiftKey ? 1000 : 100),
                        ),
                    );
                }
            });
        else return;
        e.preventDefault();
    }

    onMounted(() => addEventListener('keydown', hotkey));
    onUnmounted(() => removeEventListener('keydown', hotkey));
    return { selected, current, active, insert, remove, paste, align, order };
}
