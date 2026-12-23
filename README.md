# PhotoShare

A photo-sharing social app built with React. Pick a username, post photos with captions, like and comment on posts, and view your own profile grid. Everything is stored in your browser (localStorage), so there is no backend or sign-up.

## Features

- Username-based login (stored locally)
- Photo feed with newest posts first
- Upload a photo with a caption (images are resized in the browser before saving)
- Like posts (button or double-tap the photo) and comment
- Delete your own posts
- Profile page with post count, total likes and a photo grid
- Responsive, mobile-first layout

## Tech stack

- React 18
- Vite 5
- Plain CSS

## Run locally

```bash
npm install
npm run dev
```

Open the URL printed in the terminal (usually http://localhost:5173).

## Build for production

```bash
npm run build
npm run preview
```

## Project structure

```
src/
  App.jsx      # Login, feed, post card, new post and profile
  main.jsx     # entry point
  styles.css   # styles
```

## Notes

- This is a front-end demo. Posts live only in the browser that created them.
- Browser storage is limited (a few MB), so very many large photos will fill it.

## Live demo

Add your deployed link here after deploying (for example on Vercel).
