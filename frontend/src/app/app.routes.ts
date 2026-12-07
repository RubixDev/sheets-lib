import { Routes } from '@angular/router'
import { ScoresOverviewComponent } from './components/scores-overview/scores-overview.component'
import { ScoresPageComponent } from './components/scores-page/scores-page.component'
import { ScorePageComponent } from './components/score-page/score-page.component'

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

  { path: '**', redirectTo: '/scores?categorize=Book' },
]
