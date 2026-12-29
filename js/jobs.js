// The heavy work that loading needs. Everything here gives back plain arrays.
import { paint } from './paint.js';
import { build } from './bodies.js';
import { person } from './people.js';
import { meshVolumes, join } from './sdf.js';
import { utter } from './voices.js';
export const jobs = { paint, body: build, person, volumes: (V, cell) => join([meshVolumes(V, cell)]), utter };
