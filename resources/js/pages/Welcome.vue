<script setup lang="ts">
import { Link } from '@inertiajs/vue3';
import { ArrowRight } from '@lucide/vue';
import { useI18n } from 'vue-i18n';
import { ref } from 'vue';
import AppLayout from '@/layouts/AppLayout.vue';
import Artwork from '@/sticker/Artwork.vue';
import { samples } from '@/sticker/templates';
import { variables } from '@/sticker/batch';
const { t } = useI18n(),
    examples = ref(samples());
</script>
<template>
    <AppLayout title="Sticker Gen">
        <div class="mx-auto max-w-5xl py-5 lg:py-14">
            <div class="grid items-center gap-10 lg:grid-cols-2">
                <div>
                    <p
                        class="mb-4 font-mono text-xs font-semibold tracking-widest text-primary uppercase"
                    >
                        Sticker Gen
                    </p>
                    <h1
                        class="font-heading text-4xl leading-[1.06] font-extrabold tracking-tight text-balance lg:text-6xl"
                    >
                        {{ t('sg.headline') }}
                    </h1>
                    <p class="my-6 max-w-md text-base leading-7 text-slate-600">
                        {{ t('sg.intro') }}
                    </p>
                    <Link href="/studio?sample=0" class="action px-5 py-3"
                        >{{ t('sg.start') }}<ArrowRight :size="18"
                    /></Link>
                    <Link
                        href="/studio"
                        class="ml-3 text-sm font-semibold text-primary"
                        >{{ t('sg.resume') }}</Link
                    >
                </div>
                <div
                    class="studio-dots grid min-h-80 place-items-center overflow-hidden rounded-3xl border bg-surface-container py-12"
                >
                    <div
                        class="grid w-[78%] -rotate-6 grid-cols-2 gap-3 bg-white p-5 shadow-xl"
                    >
                        <div v-for="i in 6" :key="i" class="aspect-[2]">
                            <Artwork :design="examples[0]!" />
                        </div>
                    </div>
                </div>
            </div>
            <h2 class="heading mt-12 mb-4">{{ t('sg.templates') }}</h2>
            <div class="grid gap-4 sm:grid-cols-3">
                <Link
                    v-for="(d, i) in examples"
                    :key="i"
                    :href="'/studio?sample=' + i"
                    class="panel transition hover:border-primary hover:shadow-sm"
                    ><div
                        class="flex h-32 items-center justify-center rounded-xl bg-slate-50"
                    >
                        <div
                            class="max-w-[85%]"
                            :style="{
                                aspectRatio: d.sheet.sw / d.sheet.sh,
                                height: '75%',
                            }"
                        >
                            <Artwork
                                :design="d"
                                :fields="variables(d, {}, 0, 0)"
                            />
                        </div>
                    </div>
                    <div class="flex justify-between text-sm font-semibold">
                        {{ d.name }}<ArrowRight :size="17" /></div
                ></Link>
            </div></div
    ></AppLayout>
</template>
