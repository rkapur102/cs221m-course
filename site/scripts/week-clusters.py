"""Pick, for each course week, the cluster of cloud dots its stretch of the course path passes through.

Usage: python3 -I site/scripts/week-clusters.py <site_cloud_labels.json> <out.json>

Eric Bigelow's idea: on a week's page, the dots for that week light up and the rest fade. The cloud has no
lecture or topic labels; each dot is a sentence from a story, rated by Llama 3.1-8B (labels joined to the
site's 1500 dots from forking-paths/story-beliefs-streamlit df_max_all.csv). The story-theme rating groups
most tightly, so each week takes the NEAR dots closest to its stretch of the course path (story 748017,
week n from (n-1)/6 to n/6 of its length) and keeps those whose top theme is the stretch's most common one.
Stdlib only.
"""
import collections
import json
import math
import os
import sys

NEAR = 260
WEEKS = 5
COURSE_STORY = '748017'
HERE = os.path.dirname(os.path.abspath(__file__))
TRAJ = os.path.join(HERE, '..', 'src', 'lib', 'trajectory', 'trajectories.json')


def main():
    labels, out = sys.argv[1], sys.argv[2]
    traj = json.load(open(TRAJ))
    recs = json.load(open(labels))['points']
    theme = {r['i']: r['theme_top'][0] for r in recs}
    pts = traj['cloud']['points']
    path = traj['stories'][COURSE_STORY]
    n = len(path)
    weeks = {}
    for k in range(1, WEEKS + 1):
        j0 = round((k - 1) / (WEEKS + 1) * (n - 1))
        j1 = round(k / (WEEKS + 1) * (n - 1))
        dist = lambda p: min(math.dist(p, path[j]) for j in range(j0, j1 + 1))
        near = sorted(range(len(pts)), key=lambda i: dist(pts[i]))[:NEAR]
        top = collections.Counter(theme[i] for i in near).most_common(1)[0][0]
        weeks[str(k)] = {'theme': top, 'dots': sorted(i for i in near if theme[i] == top)}
    json.dump(weeks, open(out, 'w'), separators=(',', ':'))
    for k, w in weeks.items():
        print(k, w['theme'], len(w['dots']))


if __name__ == '__main__':
    main()
