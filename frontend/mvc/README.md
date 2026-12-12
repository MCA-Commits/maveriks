# KEC LeetBlog (frontend) - MVC layout

```
src/
├── main.jsx                  entry point
├── App.jsx                   root: connects AppController to views
├── models/                   DATA + API (no React)
│   ├── http.js               fetch client, error formatting
│   ├── authModel.js  postModel.js  commentModel.js  statsModel.js
│   ├── moderationModel.js    reports + admin
│   ├── feedbackModel.js  voiceModel.js
│   ├── constants.js  dateUtils.js  query.js
├── controllers/              STATE + LOGIC (React hooks, no JSX)
│   └── useXxxController.js   one per screen/feature
└── views/                    UI ONLY (JSX, receives data/handlers from controllers)
    ├── pages/                LoginPage, HomePage, ExplorePage, CreatePage, StreakPage, AdminPage, FeedPage, LeaderboardPage
    ├── components/           Sidebar, TopBar, PostCard, Comments, Rail, dialogs, ui
    └── styles/styles.css
```
Flow: View -> Controller hook -> Model (API) -> Controller state -> View.
