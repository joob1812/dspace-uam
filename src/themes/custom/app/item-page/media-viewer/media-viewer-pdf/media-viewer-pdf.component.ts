import { Component, Input, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';

@Component({
  selector: 'ds-media-viewer-pdf',
  template: `
    <div class="pdf-viewer-container">
      <iframe
        *ngIf="pdfUrl"
        [src]="safePdfUrl"
        width="100%"
        height="600px"
        style="border: none; border-radius: 4px;"
        title="Prévisualisation PDF">
      </iframe>
    </div>
  `,
  styles: [`
    .pdf-viewer-container {
      width: 100%;
      margin: 1rem 0;
      border: 1px solid #dee2e6;
      border-radius: 4px;
      overflow: hidden;
    }
  `],
  standalone: true,
  imports: [CommonModule],
})
export class MediaViewerPdfComponent implements OnInit {
  @Input() pdfUrl: string;
  safePdfUrl: SafeResourceUrl;

  constructor(private sanitizer: DomSanitizer) {}

  ngOnInit() {
    // Utiliser PDF.js viewer
    const viewerUrl = `/assets/pdfjs/web/viewer.html?file=${encodeURIComponent(this.pdfUrl)}`;
    this.safePdfUrl = this.sanitizer.bypassSecurityTrustResourceUrl(viewerUrl);
  }
}
