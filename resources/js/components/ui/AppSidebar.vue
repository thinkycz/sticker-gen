<script setup lang="ts">
import { Link } from '@inertiajs/vue3';
import {
    FolderOpen,
    LayoutTemplate,
    Grid2x2,
    Settings,
    Plus,
    LogOut,
    PenTool,
} from '@lucide/vue';
import { useI18n } from 'vue-i18n';
import { useSharedProps } from '@/composables/useSharedProps';
import { links } from '@/sticker/library';
import Brand from './Brand.vue';
withDefaults(defineProps<{ showBrand?: boolean }>(), { showBrand: true });
const { user, activeUrl } = useSharedProps();
const { t, locale } = useI18n();
const items = {
    designs: FolderOpen,
    templates: LayoutTemplate,
    presets: Grid2x2,
};
function language(e: Event) {
    localStorage.setItem('locale', (e.target as HTMLSelectElement).value);
    location.reload();
}
</script>
<template>
    <nav class="flex h-full flex-col gap-5 p-4">
        <Brand v-if="showBrand" class="p-2" />
        <Link class="action" :href="links.new"
            ><Plus :size="17" />{{ t('sg.new') }}</Link
        >
        <div class="flex flex-col gap-1">
            <Link
                v-if="!user"
                :href="links.draft"
                class="navlink"
                :class="{ active: activeUrl.startsWith('/studio') }"
                ><PenTool :size="18" />{{ t('sg.editor') }}</Link
            >
            <template v-for="(icon, key) in items" :key="key"
                ><Link
                    v-if="key !== 'designs' || user"
                    class="navlink"
                    :class="{ active: activeUrl === links[key] }"
                    :href="links[key]"
                    ><component :is="icon" :size="18" />{{
                        t('sg.' + key)
                    }}</Link
                ></template
            >
        </div>
        <div class="mt-auto flex flex-col gap-2 border-t pt-4">
            <template v-if="user"
                ><p class="truncate px-3 text-xs text-on-surface-variant">
                    {{ user.email }}
                </p>
                <Link
                    class="navlink"
                    :class="{ active: activeUrl === links.settings }"
                    href="/settings"
                    ><Settings :size="18" />{{ t('nav.settings') }}</Link
                >
                <Link as="button" method="post" class="navlink" href="/logout"
                    ><LogOut :size="18" />{{ t('nav.logout') }}</Link
                ></template
            >
            <template v-else
                ><select
                    :aria-label="t('fields.locale')"
                    class="control"
                    :value="locale"
                    @change="language"
                >
                    <option v-for="l in ['en', 'cs', 'vi']" :key="l" :value="l">
                        {{ t('locale.' + l) }}
                    </option>
                </select>
                <Link href="/login" class="minor">{{
                    t('auth.login.title')
                }}</Link><Link href="/register" class="action">{{
                    t('auth.register.title')
                }}</Link></template
            >
            <div class="flex justify-around text-xs text-slate-500">
                <Link href="/privacy-policy">{{
                    t('sg.privacy-policy')
                }}</Link><Link href="/terms-of-service">{{
                    t('sg.terms-of-service')
                }}</Link>
            </div>
        </div>
    </nav>
</template>
