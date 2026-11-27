import { CommonModule } from '@angular/common';
import { Component, Inject } from '@angular/core';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { FileSectionComponent as BaseComponent } from '../../../../../../../app/item-page/simple/field-components/file-section/file-section.component';
import { slideSidebarPadding } from '../../../../../../../app/shared/animations/slide';
import { ThemedFileDownloadLinkComponent } from '../../../../../../../app/shared/file-download-link/themed-file-download-link.component';
import { ThemedLoadingComponent } from '../../../../../../../app/shared/loading/themed-loading.component';
import { MetadataFieldWrapperComponent } from '../../../../../../../app/shared/metadata-field-wrapper/metadata-field-wrapper.component';
import { FileSizePipe } from '../../../../../../../app/shared/utils/file-size-pipe';
import { VarDirective } from '../../../../../../../app/shared/utils/var.directive';
import { BitstreamDataService } from '../../../../../../../app/core/data/bitstream-data.service';
import { DSONameService } from '../../../../../../../app/core/breadcrumbs/dso-name.service';
import { NotificationsService } from '../../../../../../../app/shared/notifications/notifications.service';
import { APP_CONFIG, AppConfig } from '../../../../../../../config/app-config.interface';

@Component({
  selector: 'ds-themed-item-page-file-section',
  templateUrl: './file-section.component.html',
  styleUrls: ['./file-section.component.scss'],
  animations: [slideSidebarPadding],
  standalone: true,
  imports: [
    CommonModule,
    ThemedFileDownloadLinkComponent,
    MetadataFieldWrapperComponent,
    ThemedLoadingComponent,
    TranslateModule,
    FileSizePipe,
    VarDirective,
  ],
})
export class FileSectionComponent extends BaseComponent {

  previewUrl: SafeResourceUrl | null = null;
  googleViewerUrl: SafeResourceUrl | null = null;
  previewRawUrl: string = '';
  previewDownloadUrl: string = '';
  previewFileName: string = '';
  previewOpen = false;
  useGoogleViewer = false;

  constructor(
    bitstreamDataService: BitstreamDataService,
    notificationsService: NotificationsService,
    translateService: TranslateService,
    dsoNameService: DSONameService,
    @Inject(APP_CONFIG) appConfig: AppConfig,
    private sanitizer: DomSanitizer,
  ) {
    super(bitstreamDataService, notificationsService, translateService, dsoNameService, appConfig);
  }

  openPreview(file: any) {
    // URL brute du fichier
    const rawUrl = file?._links?.content?.href || '';
    this.previewRawUrl = rawUrl;
    this.previewFileName = file?.name || 'Document';

    // URL directe sécurisée
    this.previewUrl = this.sanitizer.bypassSecurityTrustResourceUrl(rawUrl);

    // URL Google Docs Viewer
    const googleUrl = `https://docs.google.com/viewer?url=${encodeURIComponent(rawUrl)}&embedded=true`;
    this.googleViewerUrl = this.sanitizer.bypassSecurityTrustResourceUrl(googleUrl);
    // PDF : lecteur du navigateur (plus de bouton Google) ; autres formats : Google Viewer partout
    if (this.isPdf(file)) {
      const pdfjs = `/assets/pdfjs/web/viewer.html?file=${encodeURIComponent(rawUrl)}`;
      this.previewUrl = this.sanitizer.bypassSecurityTrustResourceUrl(pdfjs);
      this.googleViewerUrl = this.previewUrl;
    } else {
      this.previewUrl = this.googleViewerUrl;
    }
    this.previewDownloadUrl = file?.id ? `/bitstreams/${file.id}/download` : rawUrl;

    // Détecter mobile ou desktop
    this.useGoogleViewer = !this.isMobile();

    this.previewOpen = true;
    // Bloquer le scroll du body
    document.body.style.overflow = 'hidden';
  }

  closePreview() {
    this.previewOpen = false;
    this.previewUrl = null;
    this.googleViewerUrl = null;
    this.previewRawUrl = '';
    // Restaurer le scroll
    document.body.style.overflow = '';
  }

  toggleViewer() {
    this.useGoogleViewer = !this.useGoogleViewer;
  }

  canPreview(file: any): boolean {
    if (this.isPdf(file)) { return true; }
    const mime = (file?.format?.mimetype || file?.mimetype || '').toLowerCase();
    const name = (file?.name || '').toLowerCase();
    return /msword|wordprocessingml|ms-powerpoint|presentationml|ms-excel|spreadsheetml|opendocument|rtf/.test(mime)
      || /\.(docx?|pptx?|xlsx?|odt|odp|ods|rtf)$/.test(name);
  }

  isPdf(file: any): boolean {
    return file?.format?.mimetype === 'application/pdf' ||
           (file?.name?.toLowerCase().endsWith('.pdf'));
  }

  isMobile(): boolean {
    return window.innerWidth < 768;
  }
}
