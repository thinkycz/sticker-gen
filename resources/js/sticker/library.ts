import { get, set, del } from 'idb-keyval';
import { clone, type Design, type Saved } from './model';
export const links = {
    designs: '/dashboard',
    templates: '/templates',
    presets: '/presets',
    new: '/studio?new=1',
    draft: '/studio',
    login: '/login',
    register: '/register',
    settings: '/settings',
    open: (id: number) => '/studio/' + id,
    asset: (id: number) => '/assets/' + id,
    versions: (id: number) => '/versions/' + id,
};
export async function request<T>(
    url: string,
    method = 'GET',
    data?: object,
): Promise<T> {
    const multipart = data instanceof FormData;
    const token = document.cookie
        .split('; ')
        .find((x) => x.startsWith('XSRF-TOKEN='))
        ?.slice(11);
    const response = await fetch(url, {
        method,
        headers: {
            Accept: 'application/json',
            ...(token
                ? { 'X-XSRF-TOKEN': decodeURIComponent(token) }
                : {
                      'X-CSRF-TOKEN':
                          document.querySelector<HTMLMetaElement>(
                              'meta[name=csrf-token]',
                          )?.content ?? '',
                  }),
            ...(multipart ? {} : { 'Content-Type': 'application/json' }),
        },
        body: multipart ? data : JSON.stringify(data),
    });
    if (!response.ok)
        throw Error(response.status === 409 ? 'conflict' : 'failed');
    return response.status === 204 ? (undefined as T) : response.json();
}
export const draft = () => get<Design>('draft');
export const discard = () => del('draft');
export const saveDraft = (d: Design) => set('draft', clone(d));
export async function upload(file: Blob) {
    const form = new FormData();
    form.append('image', file, 'image.' + file.type.split('/')[1]);
    return (await request<{ id: number }>('/assets', 'POST', form)).id;
}
export async function cloudCopy(d: Design) {
    const doc = clone(d);
    for (const e of doc.elements) {
        if (e.type === 'image' && typeof e.asset === 'string') {
            e.asset = await upload(await (await fetch(e.asset)).blob());
        }
    }
    return doc;
}
export function library(kind: 'designs' | 'presets') {
    const path = '/library/' + kind;
    return {
        list: () => request<Saved[]>(path),
        save: (document: Design, item?: Pick<Saved, 'id' | 'revision'>) =>
            request<Pick<Saved, 'id' | 'revision'>>(
                path + (item ? '/' + item.id : ''),
                item ? 'PUT' : 'POST',
                { document, revision: item?.revision },
            ),
        remove: (id: number) => request<void>(path + '/' + id, 'DELETE'),
    };
}
