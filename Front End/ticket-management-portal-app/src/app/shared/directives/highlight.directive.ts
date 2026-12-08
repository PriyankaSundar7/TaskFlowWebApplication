import { Directive, ElementRef, Renderer2, inject, input, OnInit } from '@angular/core';

@Directive({
  selector: '[appHighlight]',
})
export class HighlightDirective implements OnInit {
  private el = inject(ElementRef<HTMLElement>);
  private renderer = inject(Renderer2);

  appHighlight = input<string>('yellow');

  ngOnInit() {
    this.renderer.setStyle(this.el.nativeElement, 'background-color', this.appHighlight());
    this.renderer.setStyle(this.el.nativeElement, 'padding', '0 0.25rem');
    this.renderer.setStyle(this.el.nativeElement, 'border-radius', '3px');
  }
}
