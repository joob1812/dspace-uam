import { NgModule } from '@angular/core';
import { EagerThemeModule as DSpaceEagerThemeModule } from './dspace/eager-theme.module';
import { EagerThemeModule as CustomEagerThemeModule } from './custom/eager-theme.module';

@NgModule({
  imports: [
    DSpaceEagerThemeModule,
    CustomEagerThemeModule,
  ],
})
export class EagerThemesModule {}
