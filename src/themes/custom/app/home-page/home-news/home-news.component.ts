import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HomeNewsComponent as BaseComponent } from '../../../../../app/home-page/home-news/home-news.component';

@Component({
  selector: 'ds-themed-home-news',
  styleUrls: ['./home-news.component.scss'],
  templateUrl: './home-news.component.html',
  standalone: true,
  imports: [RouterLink],
})
export class HomeNewsComponent extends BaseComponent {}
