import {
  AsyncPipe,
  NgFor,
  NgIf,
} from '@angular/common';
import {
  Component,
  Input,
  OnChanges,
  OnDestroy,
} from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import {
  BehaviorSubject,
  Observable,
  Subscription,
} from 'rxjs';

import { DSpaceObjectType } from '../../../../../../app/core/shared/dspace-object-type.model';
import { Item } from '../../../../../../app/core/shared/item.model';
import { toDSpaceObjectListRD } from '../../../../../../app/core/shared/operators';
import { SearchService } from '../../../../../../app/core/shared/search/search.service';
import { ViewMode } from '../../../../../../app/core/shared/view-mode.model';
import { ThemedLoadingComponent } from '../../../../../../app/shared/loading/themed-loading.component';
import { ListableObjectComponentLoaderComponent } from '../../../../../../app/shared/object-collection/shared/listable-object/listable-object-component-loader.component';
import { PaginationComponentOptions } from '../../../../../../app/shared/pagination/pagination-component-options.model';
import { PaginatedSearchOptions } from '../../../../../../app/shared/search/models/paginated-search-options.model';
import { SearchFilter } from '../../../../../../app/shared/search/models/search-filter.model';

/**
 * UAM - "Documents similaires" : suggestion basee sur les metadonnees
 * (auteur en priorite, puis mots du titre en repli), via l'API Discovery.
 */
@Component({
  selector: 'ds-related-documents',
  standalone: true,
  templateUrl: './related-documents.component.html',
  styleUrls: ['./related-documents.component.scss'],
  imports: [NgIf, NgFor, AsyncPipe, TranslateModule, ListableObjectComponentLoaderComponent, ThemedLoadingComponent],
})
export class RelatedDocumentsComponent implements OnChanges, OnDestroy {

  @Input() item: Item;

  viewMode = ViewMode.ListElement;

  loading$ = new BehaviorSubject<boolean>(true);
  results$ = new BehaviorSubject<Item[]>([]);

  private sub: Subscription;

  constructor(private searchService: SearchService) {}

  ngOnChanges(): void {
    if (!this.item) { return; }
    this.loading$.next(true);
    this.results$.next([]);
    this.loadByAuthor();
  }

  private loadByAuthor(): void {
    const author = this.item.firstMetadataValue('dc.contributor.author');

    if (!author) {
      this.loadByTitle();
      return;
    }

    this.runSearch(
      new PaginatedSearchOptions({
        dsoTypes: [DSpaceObjectType.ITEM],
        filters: [new SearchFilter('f.author', [author], 'equals')],
        pagination: Object.assign(new PaginationComponentOptions(), { id: 'related-author', currentPage: 1, pageSize: 6 }),
      }),
      () => this.loadByTitle(),
    );
  }

  private loadByTitle(): void {
    const title = this.item.firstMetadataValue('dc.title');
    const keywords = (title || '').split(/\s+/).filter((w) => w.length > 3).slice(0, 4).join(' ');

    if (!keywords) {
      this.finish([]);
      return;
    }

    this.runSearch(
      new PaginatedSearchOptions({
        query: keywords,
        dsoTypes: [DSpaceObjectType.ITEM],
        pagination: Object.assign(new PaginationComponentOptions(), { id: 'related-title', currentPage: 1, pageSize: 6 }),
      }),
      () => this.finish([]),
    );
  }

  private runSearch(options: PaginatedSearchOptions, onEmpty: () => void): void {
    this.sub?.unsubscribe();
    this.sub = (this.searchService.search(options).pipe(
      toDSpaceObjectListRD(),
    ) as Observable<any>).subscribe((rd) => {
      if (rd.hasSucceeded) {
        const items: Item[] = (rd.payload?.page ?? [])
          .filter((it: Item) => it?.uuid && it.uuid !== this.item.uuid);

        if (items.length > 0) {
          this.finish(items.slice(0, 5));
        } else {
          onEmpty();
        }
      } else if (rd.hasFailed) {
        onEmpty();
      }
    });
  }

  private finish(items: Item[]): void {
    this.results$.next(items);
    this.loading$.next(false);
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }
}
