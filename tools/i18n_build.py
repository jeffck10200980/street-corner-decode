# -*- coding: utf-8 -*-
"""多語系建置：
1. 由 i18n/ui.json（繁中、英文、日文）自動產生簡體中文，輸出 i18n/strings.js。
2. 把 data/points.json、data/timeline.json（繁中原稿）轉成簡體中文版 *.zh-Hans.json。
   英文、日文的資料檔（*.en.json、*.ja.json）是人工翻譯，這支程式不動它們，只檢查結構是否與繁中原稿一致。

用法：python -X utf8 tools/i18n_build.py
需要：pip install opencc-python-reimplemented
修改繁中內容後重跑一次；英文、日文要另外手動更新。
"""
import io, json, os, sys
import opencc

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
cc = opencc.OpenCC('tw2sp')  # 臺灣正體 → 簡體，含常用詞彙轉換
KEEP = {'id', 'url', 'href', 'layer', 'lat', 'lng', 'no', 'home', 'center', 'zoom', 'from', 'to', 'axis', 'ref'}


def conv(v, key=None):
    if key in KEEP:
        return v
    if isinstance(v, str):
        return cc.convert(v)
    if isinstance(v, list):
        return [conv(x) for x in v]
    if isinstance(v, dict):
        return {k: conv(x, k) for k, x in v.items()}
    return v


def same_shape(a, b, path='$'):
    """結構檢查：鍵、陣列長度、不翻譯的欄位都要與原稿相同。回傳問題清單。"""
    out = []
    if type(a) is not type(b):
        return ['%s: 型別不同' % path]
    if isinstance(a, dict):
        if set(a) != set(b):
            out.append('%s: 鍵不同 %s' % (path, sorted(set(a) ^ set(b))))
        for k in a:
            if k in b:
                if k in KEEP and a[k] != b[k]:
                    out.append('%s.%s: 不翻譯的欄位被改動' % (path, k))
                else:
                    out += same_shape(a[k], b[k], path + '.' + k)
    elif isinstance(a, list):
        if len(a) != len(b):
            out.append('%s: 陣列長度 %d ≠ %d' % (path, len(a), len(b)))
        for i, (x, y) in enumerate(zip(a, b)):
            out += same_shape(x, y, '%s[%d]' % (path, i))
    return out


ui = json.load(io.open('i18n/ui.json', encoding='utf-8'))
ui['zh-Hans'] = conv(ui['zh-Hant'])
ui['zh-Hans'].update({'lang.name': '简体中文', 'lang.short': '简中'})
for lang in ('en', 'ja'):
    miss = set(ui['zh-Hant']) - set(ui[lang])
    if miss:
        print('警告：%s 缺少介面字串 %s（會顯示繁中）' % (lang, sorted(miss)))
order = ['zh-Hant', 'zh-Hans', 'en', 'ja']
js = ('/* 自動產生，請改 i18n/ui.json 後執行 tools/i18n_build.py */\n'
      'window.I18N_STRINGS = ' + json.dumps({k: ui[k] for k in order}, ensure_ascii=False, indent=1) + ';\n')
io.open('i18n/strings.js', 'w', encoding='utf-8').write(js)
print('i18n/strings.js 已更新')

for name in ('points', 'timeline'):
    src = json.load(io.open('data/%s.json' % name, encoding='utf-8'))
    json.dump(conv(src), io.open('data/%s.zh-Hans.json' % name, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
    print('data/%s.zh-Hans.json 已更新' % name)
    for lang in ('en', 'ja'):
        f = 'data/%s.%s.json' % (name, lang)
        if not os.path.exists(f):
            print('（尚無 %s，該語言會顯示繁中）' % f)
            continue
        probs = same_shape(src, json.load(io.open(f, encoding='utf-8')))
        print('%s 結構%s' % (f, '一致' if not probs else '有問題：\n  ' + '\n  '.join(probs[:20])))
