import { defineConfig, globalIgnores } from 'eslint/config'

import globalsPkg from 'globals'
import pluginVue from 'eslint-plugin-vue'
import neostandard, { plugins } from 'neostandard'

const { browser, node } = globalsPkg

// 构建注入全局：库（vite.config.js define）与 demo（vite.demo.config.js define）均注入 __version__ / __env__
const defineGlobals = {
  __version__: 'readonly',
  __env__: 'readonly'
}

// <script setup> 编译宏（原 eslintrc 的 vue/setup-compiler-macros 等价物；plugin-vue 预设不提供 globals）
const scriptSetupMacros = {
  defineProps: 'readonly',
  defineEmits: 'readonly',
  defineExpose: 'readonly',
  defineOptions: 'readonly',
  defineModel: 'readonly',
  defineSlots: 'readonly',
  withDefaults: 'readonly'
}

const neostandardConfigs = neostandard()

// 按风格/非风格拆出基座规则，复用到 .vue（vue-eslint-parser 下 script 块按普通 JS AST 校验）
function collectRules (configs, style) {
  const rules = {}

  for (const config of configs) {
    if (!config.rules) continue
    if (config.name?.includes('/jsx')) continue // jsx 规则面向 jsx 文件，.vue 不适用
    if ((config.name?.startsWith('neostandard/style')) !== style) continue

    Object.assign(rules, config.rules)
  }

  return rules
}

export default defineConfig([
  globalIgnores([
    'dist/**',
    'demo/dist/**',
    'docs-site/.vitepress/cache/**',
    'docs-site/.vitepress/dist/**',
    'docs-site/dist/**',
    'agent-docs/**',
    'todo/**',
    '.playwright-mcp/**'
  ]),
  ...neostandardConfigs,
  {
    // mussel 项目口径覆盖（.js 与 .vue 统一；合并自原 .eslintrc rules）
    files: ['**/*.{js,mjs,cjs,vue}'],
    rules: {
      complexity: ['warn', 10],
      'max-len': ['warn', {
        code: 120,
        tabWidth: 2,
        ignoreUrls: true,
        ignoreComments: true,
        ignoreRegExpLiterals: true,
        ignoreTrailingComments: true
      }],
      'no-shadow': 'error',
      'no-void': ['error', { allowAsStatement: true }]
    }
  },
  {
    // src/ 纯浏览器语境 + 构建注入宏
    files: ['src/**/*.{js,vue}'],
    languageOptions: { globals: { ...browser, ...defineGlobals } }
  },
  {
    files: ['demo/**/*.{js,vue}'],
    languageOptions: { globals: { ...browser, ...defineGlobals } }
  },
  {
    // docs-site 主题运行于浏览器（config.mts 为 TS，不在 eslint 默认扫描范围）
    files: ['docs-site/**/*.mjs'],
    languageOptions: { globals: browser }
  },
  {
    // vite/vitest 配置与 scripts 由 node 进程执行
    files: ['*.config.js', 'scripts/**/*.mjs'],
    languageOptions: { globals: node }
  },

  // .vue 文件：vue3-recommended 预设（含 vue-eslint-parser 装载）+ 基座规则复用 + 原口径覆盖
  ...pluginVue.configs['flat/recommended'],
  {
    files: ['**/*.vue'],

    // n / promise 与基座注册的实例同源（ESLint 10 要求插件与引用其规则的配置对象同块注册）
    plugins: { '@stylistic': plugins['@stylistic'], n: plugins.n, promise: plugins.promise },
    languageOptions: { globals: scriptSetupMacros },
    rules: {
      ...collectRules(neostandardConfigs, false),
      ...collectRules(neostandardConfigs, true),

      // script 缩进交给 vue/script-indent（模板缩进走 vue/html-indent），基座 indent 类规则让位
      '@stylistic/indent': 'off',
      '@stylistic/template-curly-spacing': 'off',

      // 合并自原 .eslintrc 的 vue 口径
      'vue/html-indent': ['warn', 2, { alignAttributesVertically: false }],
      'vue/script-indent': ['error', 2, { baseIndent: 1, switchCase: 1 }],
      'vue/no-v-html': 'off',
      'vue/require-prop-types': 'off',
      'vue/require-default-prop': 'off',
      'vue/max-attributes-per-line': 'off',
      'vue/multi-word-component-names': 'off',
      'vue/html-closing-bracket-newline': ['error', { singleline: 'never', multiline: 'never' }]
    }
  },
  {
    // @stylistic 补充口径（合并自 markdune 参考配置），置于基座之后以覆盖同名规则。
    // plugins['@stylistic'] 与基座注册的实例同源（neostandard 嵌套 5.10.0）；勿 import 根依赖
    // @stylistic/eslint-plugin（6.0.1），同一插件 key 双实例注册会冲突。
    // 仅保留 neostandard 默认不含的 2 条；no-multiple-empty-lines / eol-last / padded-blocks /
    // lines-between-class-members 已与 0.14.x 默认同参（原条目仅 severity warn 之差，移除后按默认 error 生效）
    files: ['**/*.{js,mjs,cjs,vue}'],
    plugins: { '@stylistic': plugins['@stylistic'] },
    rules: {
      // 独立注释：上方空 1 行、下方 0 行；允许块首/文件首注释上方无空行
      '@stylistic/lines-around-comment': [
        'warn',
        {
          beforeBlockComment: true,
          afterBlockComment: false,
          beforeLineComment: true,
          afterLineComment: false,
          allowBlockStart: true,
          allowObjectStart: true,
          allowArrayStart: true,
          allowClassStart: true,
          allowInterfaceStart: true,
          allowTypeStart: true,
          allowEnumStart: true,
          allowModuleStart: true,
        }
      ],

      // 语句间空行分段（注意顺序：后声明的规则覆盖先声明的规则）
      '@stylistic/padding-line-between-statements': [
        'warn',

        // [引入语句] 整个引入区之后空 1 行；import 之间允许保留分组空行
        { blankLine: 'always', prev: ['import', 'cjs-import'], next: '*' },
        { blankLine: 'any', prev: ['import', 'cjs-import'], next: ['import', 'cjs-import'] },

        // [变量声明] 声明语句与非声明语句之间空 1 行；声明之间允许连写或按解构/普通分段
        { blankLine: 'always', prev: ['const', 'let', 'var'], next: '*' },
        { blankLine: 'always', prev: '*', next: ['const', 'let', 'var'] },
        { blankLine: 'any', prev: ['const', 'let', 'var'], next: ['const', 'let', 'var'] },

        // [控制流] 控制流上下各空 1 行；连续单行 if（如函数开头前置校验）允许连写
        { blankLine: 'always', prev: '*', next: ['if', 'for', 'while', 'do', 'switch', 'try'] },
        { blankLine: 'always', prev: ['if', 'for', 'while', 'do', 'switch', 'try'], next: '*' },
        { blankLine: 'any', prev: 'if', next: 'if' },

        // [顶层定义] 常量/类型与函数/类之间空 1 行；同类单行 type/interface/enum 允许连写
        { blankLine: 'always', prev: '*', next: ['function', 'class', 'interface', 'type', 'enum'] },
        { blankLine: 'always', prev: ['function', 'class', 'interface', 'type', 'enum'], next: '*' },
        { blankLine: 'any', prev: ['interface', 'type', 'enum'], next: ['interface', 'type', 'enum'] },

        // [多行代码块] 多行控制流（含不带花括号的多行 if/else）、函数、类、多行类型定义前后必须空 1 行
        { blankLine: 'always', prev: '*', next: 'multiline-block-like' },
        { blankLine: 'always', prev: 'multiline-block-like', next: '*' },

        // [返回语句] return 与前面语句之间空 1 行（块首唯一语句时无前驱语句，自动不空行）
        { blankLine: 'always', prev: '*', next: 'return' }
      ]
    }
  }
])
