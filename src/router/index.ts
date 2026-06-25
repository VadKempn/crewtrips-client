import { createRouter, createWebHistory } from 'vue-router';
import MapPage from '../pages/MapPage.vue';
import MyTrips from '../pages/MyTrips.vue';
import Profile from '../pages/Profile.vue';
import Members from '../pages/Members.vue';
import NewTrip from '../pages/NewTrip.vue';
import OfficeTrips from '../pages/OfficeTrips.vue';
import TripDetails from '../pages/TripDetails.vue';
import Login from '../pages/Login.vue';
import Register from '../pages/Register.vue';
import RegisterCompany from '../pages/RegisterCompany.vue';
import NotFound from '../pages/NotFound.vue';
import { useAuthStore } from '../stores/auth';

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: MapPage, meta: { requiresAuth: true } },
    { path: '/trips/new', component: NewTrip, meta: { requiresAuth: true } },
    { path: '/trips/:id', component: TripDetails, meta: { requiresAuth: true } },
    {
      path: '/offices/:id/trips',
      component: OfficeTrips,
      meta: { requiresAuth: true },
    },
    { path: '/my-trips', component: MyTrips, meta: { requiresAuth: true } },
    { path: '/profile', component: Profile, meta: { requiresAuth: true } },
    { path: '/members', component: Members, meta: { requiresAuth: true } },
    { path: '/login', component: Login, meta: { guestOnly: true } },
    { path: '/register', component: Register, meta: { guestOnly: true } },
    {
      path: '/register-company',
      component: RegisterCompany,
      meta: { guestOnly: true },
    },
    { path: '/:pathMatch(.*)*', component: NotFound },
  ],
});

router.beforeEach(async (to) => {
  const auth = useAuthStore();
  if (!auth.ready) {
    await auth.fetchMe();
  }
  if (to.meta.requiresAuth && !auth.user) {
    return { path: '/login' };
  }
  if (to.meta.guestOnly && auth.user) {
    return { path: '/' };
  }
});

export default router;
