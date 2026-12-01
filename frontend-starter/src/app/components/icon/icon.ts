import { Component, input } from '@angular/core';

const paths = {
  search: 'M21 21l-4.4-4.4 M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z',
  home: 'm3 10 9-7 9 7v9a2 2 0 0 1-2 2h-4v-7H9v7H5a2 2 0 0 1-2-2Z',
  compass: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z M16 8l-2 6-6 2 2-6 6-2Z',
  folder: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z',
  share: 'M12 16V3m-5 5 5-5 5 5M5 13H4v7h16v-7h-1',
  people: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-4M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm4-4a4 4 0 0 1 0 8',
  user: 'M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2m11-14a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
  arrow: 'M3 12h17m-6-6 6 6-6 6',
  left: 'M21 12H4m6-6-6 6 6 6',
  chevron: 'm6 9 6 6 6-6',
  bookmark: 'M6 4h12v17l-6-4-6 4Z',
  plus: 'M12 5v14M5 12h14',
  file: 'M5 3h9l5 5v13H5Z M14 3v6h5 M8 13h8m-8 4h6',
  lock: 'M6 10V8a6 6 0 0 1 12 0v2m-13 0h14v11H5Z m7 5v2',
  globe: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM2 12h20m-10-10a15 15 0 0 1 0 20 15 15 0 0 1 0-20Z',
  download: 'M12 3v13m-5-5 5 5 5-5M4 17v4h16v-4',
  upload: 'M12 16V3m-5 5 5-5 5 5M4 17v4h16v-4',
  close: 'M6 6l12 12M18 6 6 18',
  menu: 'M4 6h16M4 12h16M4 18h16',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 6v6l4 2',
  check: 'm4 12 5 5L20 6',
  sparkle: 'M12 2c0 6 4 10 10 10-6 0-10 4-10 10 0-6-4-10-10-10 6 0 10-4 10-10Z',
};

@Component({
  selector: 'fl-icon',
  template: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path [attr.d]="paths[name()]"/></svg>',
  styles: ':host{display:inline-flex;flex:none;vertical-align:middle} svg{width:var(--icon-size,22px);height:var(--icon-size,22px)}',
})
export class IconComponent {
  readonly name = input.required<keyof typeof paths>();
  readonly paths = paths;
}
