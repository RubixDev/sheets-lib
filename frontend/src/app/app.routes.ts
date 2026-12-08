import { Routes } from '@angular/router'
import { ScoresOverviewComponent } from './components/scores-overview/scores-overview.component'
import { ScoresPageComponent } from './components/scores-page/scores-page.component'
import { ScorePageComponent } from './components/score-page/score-page.component'
import { ArchivePageComponent } from './components/archive-page/archive-page.component'
import { TagsPageComponent } from './components/tags-page/tags-page.component'

export const routes: Routes = [
  {
    path: 'scores',
    component: ScoresPageComponent,
    children: [
      { path: '', component: ScoresOverviewComponent },
      { path: ':instrument', component: ScoresOverviewComponent },
    ],
  },

  { path: 'score/:id', component: ScorePageComponent },

  { path: 'archive', component: ArchivePageComponent },
  { path: 'tags', component: TagsPageComponent },

  { path: '**', redirectTo: '/scores?categorize=Book' },
]
