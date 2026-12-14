/**
 * Propuestas: 6 ejes con icono SVG en línea, título y texto breve (03-secciones). Lorem ipsum hasta tener
 * los textos reales (decisión del cliente). `icon` elige uno de los glifos de `ProposalIcon` (ui/icons.tsx).
 */
export type ProposalIconName = 'shield' | 'sprout' | 'book' | 'heart' | 'road' | 'people'

export interface ProposalAxis {
  readonly id: string
  readonly icon: ProposalIconName
  readonly title: string
  readonly text: string
}

export const propuestas = {
  intro:
    'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.',
  axes: [
    {
      id: 'eje-1',
      icon: 'shield',
      title: 'Lorem ipsum',
      text: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Integer posuere erat a ante venenatis dapibus.',
    },
    {
      id: 'eje-2',
      icon: 'sprout',
      title: 'Dolor sit amet',
      text: 'Donec ullamcorper nulla non metus auctor fringilla. Vestibulum id ligula porta felis euismod semper.',
    },
    {
      id: 'eje-3',
      icon: 'book',
      title: 'Consectetur',
      text: 'Maecenas faucibus mollis interdum. Cras mattis consectetur purus sit amet fermentum lorem.',
    },
    {
      id: 'eje-4',
      icon: 'heart',
      title: 'Adipiscing elit',
      text: 'Aenean lacinia bibendum nulla sed consectetur. Nullam quis risus eget urna mollis ornare vel eu leo.',
    },
    {
      id: 'eje-5',
      icon: 'road',
      title: 'Sed do eiusmod',
      text: 'Etiam porta sem malesuada magna mollis euismod. Curabitur blandit tempus porttitor ligula.',
    },
    {
      id: 'eje-6',
      icon: 'people',
      title: 'Tempor incididunt',
      text: 'Vivamus sagittis lacus vel augue laoreet rutrum faucibus dolor auctor. Morbi leo risus porta.',
    },
  ] satisfies readonly ProposalAxis[],
} as const
