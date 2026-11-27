import { CommonModule } from '@angular/common';
import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  ViewChild,
} from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import { Chart, registerables } from 'chart.js';
import { Subscription } from 'rxjs';
import { switchMap } from 'rxjs/operators';

import { SiteDataService } from '../../../../../app/core/data/site-data.service';
import { Site } from '../../../../../app/core/shared/site.model';
import { UsageReport } from '../../../../../app/core/statistics/models/usage-report.model';
import { UsageReportDataService } from '../../../../../app/core/statistics/usage-report-data.service';
import { ThemedLoadingComponent } from '../../../../../app/shared/loading/themed-loading.component';
import { VarDirective } from '../../../../../app/shared/utils/var.directive';
import { StatisticsPageDirective } from '../../../../../app/statistics-page/statistics-page/statistics-page.directive';
import { StatisticsTableComponent } from '../../../../../app/statistics-page/statistics-table/statistics-table.component';

Chart.register(...registerables);

/**
 * UAM custom site-wide statistics page (overrides default site-statistics-page).
 */
@Component({
  selector: 'ds-themed-site-statistics-page',
  templateUrl: './site-statistics-page.component.html',
  styleUrls: ['./site-statistics-page.component.scss'],
  standalone: true,
  imports: [CommonModule, VarDirective, ThemedLoadingComponent, StatisticsTableComponent, TranslateModule],
})
export class SiteStatisticsPageComponent extends StatisticsPageDirective<Site> implements AfterViewInit, OnDestroy {

  @ViewChild('monthlyChart') monthlyChartRef: ElementRef<HTMLCanvasElement>;

  types: string[] = [
    'TotalVisits',
    'TotalVisitsPerMonth',
    'TopCountries',
    'TopCities',
  ];

  totalVisits = 0;
  monthlyReport: UsageReport;
  countriesReport: UsageReport;
  citiesReport: UsageReport;
  topDocuments: any[] = [];

  private monthlyChart: Chart;
  private reportsSub: Subscription;
  private topDocsSub: Subscription;

  constructor(
    protected siteService: SiteDataService,
    protected usageReportDataService: UsageReportDataService,
  ) {
    super();
  }

  protected getScope$() {
    return this.siteService.find();
  }

  ngOnInit(): void {
    super.ngOnInit();

    this.reportsSub = this.reports$.subscribe((reports) => {
      const totalVisitsReport = reports.find((r) => r.reportType === 'TotalVisits');
      this.totalVisits = (totalVisitsReport?.points?.[0]?.values as any)?.views ?? 0;

      this.monthlyReport = reports.find((r) => r.reportType === 'TotalVisitsPerMonth');
      this.countriesReport = reports.find((r) => r.reportType === 'TopCountries');
      this.citiesReport = reports.find((r) => r.reportType === 'TopCities');

      setTimeout(() => this.renderMonthlyChart(), 0);
    });

    this.topDocsSub = this.scope$.pipe(
      switchMap((scope) =>
        this.usageReportDataService.searchStatistics(scope._links.self.href, 0, 10),
      ),
    ).subscribe((reports) => {
      const perObjectReport = reports.find((r) => r.reportType === 'TotalVisits');
      this.topDocuments = (perObjectReport?.points ?? [])
        .filter((p) => p.type === 'item')
        .sort((a, b) => (b.values as any).views - (a.values as any).views);
    });
  }

  ngAfterViewInit(): void {
    this.renderMonthlyChart();
  }

  ngOnDestroy(): void {
    this.reportsSub?.unsubscribe();
    this.topDocsSub?.unsubscribe();
    this.monthlyChart?.destroy();
  }

  private renderMonthlyChart(): void {
    if (!this.monthlyChartRef?.nativeElement || !this.monthlyReport?.points?.length) {
      return;
    }
    this.monthlyChart?.destroy();

    const labels = this.monthlyReport.points.map((p) => p.label);
    const values = this.monthlyReport.points.map((p) => (p.values as any).views);

    this.monthlyChart = new Chart(this.monthlyChartRef.nativeElement, {
      type: 'line',
      data: {
        labels,
        datasets: [{
          label: 'Consultations',
          data: values,
          borderColor: '#A0522D',
          backgroundColor: 'rgba(160, 82, 45, 0.15)',
          tension: 0.35,
          fill: true,
          pointBackgroundColor: '#A0522D',
          pointRadius: 4,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: { y: { beginAtZero: true } },
      },
    });
  }

  getBarWidth(count: number, max: number): string {
    if (!max) { return '0%'; }
    return Math.round((count / max) * 100) + '%';
  }

  getMaxCountry(): number {
    return (this.countriesReport?.points?.[0]?.values as any)?.views ?? 0;
  }

  getMaxCity(): number {
    return (this.citiesReport?.points?.[0]?.values as any)?.views ?? 0;
  }

  getMaxDoc(): number {
    return (this.topDocuments?.[0]?.values as any)?.views ?? 0;
  }
}
