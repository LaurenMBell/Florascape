# Design

## Overview
Plant/animal identification game and social app. Users can photograph plants, get a species-level ID or manually select one, share their findings with others and see others findings, earn cosmetics, and compete in challenges. React Native/Expo app with Supabase backend.

## Architecture
Mobile app (React Native, Expo): iOS, Android, and web user interface and reusable UI components
Backend (Supabase): auth and data storage
API integrations: iNaturalist API for species identification
Data model: Relational (PostgreSQL on Supabase)

## Interfaces
Taxonomy data: currently a static USDA species download; may switch to iNaturalist (see Open questions)
Image recognition model: open-source species classification model. We are still looking for options (see Open questions)

## Data
Stored in PostgreSQL on Supabase:
sighting: a user's species sighting (photo path, thumbhash, coordinates, time, description, likes), linked to a user and species
organism: reference list of species (scientific and common names), currently from a USDA dataset
profiles: user profile linked to Supabase auth (username, avatar, bio, favorite species, XP, level, sighting and friend counts)
sighting_with_location: view combining sightings with user and species info and lat/lng, for the feed and map

## Deployment
Backend: hosted on Supabase (database + auth)
Mobile app: distributed through Expo for testing and demos; app store release TBD
Recognition model: hosting still undecided (see Open questions)

## Open questions
Since the last checkpoint, we confirmed that iNaturalist's models are not publicly available. So, our questions have shifted to this:
How can we replicate iNaturalist's photo recognition features with open-source alternatives, and what accuracy is realistic for our project?
How should we host our recognition model (self-hosted, a hosted inference API, or a cloud function)?
What should our taxonomy data source be? We currently use a static USDA download, but are considering iNaturalist (static or continuous updates) for compatibility.

## Deferred decisions
Image recognition model and hosting: deferred until we research open-source options
Gamification features (XP, levels): deferred, since we prioritized the social features first
