<script setup lang="ts">
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import DataTable from '@/components/ui/DataTable.vue';
import { parse, type Row } from './batch';
const { t } = useI18n();
const emit = defineEmits<{ apply: [Row[]] }>();
const raw = ref(''),
    error = ref(''),
    rows = ref<Row[]>([]),
    fields = ref<string[]>([]),
    names = ref<string[]>([]);
function read() {
    error.value = '';
    rows.value = [];
    try {
        const result = parse(raw.value);
        fields.value = result.fields;
        names.value = [...result.fields];
        rows.value = result.rows;
    } catch (e) {
        error.value =
            (e instanceof Error && e.message === 'tooMany'
                ? t('sg.limit')
                : t('sg.invalidData')) +
            ' ' +
            (e instanceof Error && Number(e.message) ? e.message : '');
    }
}
async function file(event: Event) {
    const f = (event.target as HTMLInputElement).files?.[0];
    if (f) {
        try {
            raw.value = await f.text();
            read();
        } catch {
            rows.value = [];
            error.value = t('sg.invalidData');
        }
    }
}
function apply() {
    const keys = names.value.map((n) => n.trim());
    if (
        new Set(keys).size !== keys.length ||
        keys.some(
            (k) =>
                !k ||
                /[{}]/.test(k) ||
                ['row', 'col', 'index', 'number'].includes(k),
        )
    ) {
        error.value = t('sg.invalidData');
        return;
    }
    emit(
        'apply',
        rows.value.map((r) =>
            Object.fromEntries(
                fields.value.map((key, i) => [keys[i]!, r[key]!]),
            ),
        ),
    );
}
</script>
<template>
    <div class="space-y-4">
        <p class="text-sm text-slate-600">{{ t('sg.importHelp') }}</p>
        <input
            class="control"
            type="file"
            :aria-label="t('sg.batch')"
            accept=".csv,.tsv,.txt"
            @change="file"
        />
        <textarea
            :aria-label="t('sg.paste')"
            v-model="raw"
            class="control font-mono"
            rows="5"
            :placeholder="t('sg.paste')"
            @input="read"
        />
        <p v-if="error" role="alert" class="text-sm text-red-700">
            {{ error }}
        </p>
        <div v-if="rows.length" class="overflow-auto">
            <p class="mb-2 text-sm">{{ rows.length }} {{ t('sg.records') }}</p>
            <DataTable
                ><thead>
                    <tr>
                        <th v-for="(key, i) in fields" :key="key">
                            <input
                                v-model="names[i]"
                                class="control min-w-32"
                                :aria-label="key"
                            />
                        </th>
                    </tr>
                </thead>
                <tbody>
                    <tr v-for="(row, i) in rows.slice(0, 5)" :key="i">
                        <td v-for="key in fields" :key="key" class="p-2">
                            {{ row[key] }}
                        </td>
                    </tr>
                </tbody></DataTable
            >
        </div>
        <div class="flex justify-end gap-2">
            <button class="minor" @click="emit('apply', [])">
                {{ t('sg.clear') }}</button><button
                class="action"
                :disabled="!rows.length"
                @click="apply"
            >
                {{ t('sg.apply') }}
            </button>
        </div>
    </div>
</template>
