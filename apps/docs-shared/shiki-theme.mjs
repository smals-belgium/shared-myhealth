/** Shiki theme in the MyHealth palette (blues and greens, AA contrast on white). */
export const myhealthTheme = {
  name: 'myhealth-light',
  type: 'light',
  colors: {
    'editor.background': '#ffffff',
    'editor.foreground': '#3d5568',
  },
  settings: [
    {
      scope: ['comment', 'punctuation.definition.comment'],
      settings: { foreground: '#5f7a8c', fontStyle: 'italic' },
    },
    {
      scope: ['keyword', 'storage', 'keyword.operator.new'],
      settings: { foreground: '#3f3fd9' },
    },
    {
      scope: ['string', 'punctuation.definition.string'],
      settings: { foreground: '#00a878' },
    },
    {
      scope: ['constant.numeric', 'constant.language', 'support.constant'],
      settings: { foreground: '#22bd86' },
    },
    {
      scope: ['entity.name.function', 'support.function', 'meta.function-call'],
      settings: { foreground: '#0085e5' },
    },
    {
      scope: [
        'entity.name.type',
        'entity.name.class',
        'support.type',
        'support.class',
        'entity.other.inherited-class',
      ],
      settings: { foreground: '#0097a7' },
    },
    {
      scope: ['entity.name.tag', 'support.type.property-name.json'],
      settings: { foreground: '#3f3fd9' },
    },
    {
      scope: ['entity.other.attribute-name', 'variable.other.property'],
      settings: { foreground: '#22bd86' },
    },
    {
      scope: ['variable.parameter', 'variable.other.readwrite'],
      settings: { foreground: '#3d5568' },
    },
    {
      scope: ['punctuation', 'meta.brace', 'keyword.operator'],
      settings: { foreground: '#7a8fa0' },
    },
  ],
};
