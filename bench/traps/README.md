# Traps

Pairs of functions that look like copies and are not. `l08_D_a` and `l08_D_b` are different, and there is something one can hand in that shows it. `l09_S_a` and `l09_S_b` are the same, so that nobody passes this by saying "different" to everything.

    npm run bench:traps

repolly must not call any of the different ones certain. "Seems to do the same" is fine, and so is a pair it cannot ask.

## Set one yourself

Think of two functions that somebody could take for the same, add them to the file they fit into (or to a new one), and run it. If repolly falls for it, [tell us](https://github.com/datonefeed/repolly/issues/new?template=wrong-flock.yml) or open a pull request with nothing but the pair. That is worth more than any feature.

A good trap is one that people would argue about in a review: `>` and `>=`, a token that is good for another half a minute, the first cookie of that name or the last. What JavaScript itself calls the same, like 0 and -0, is none.
