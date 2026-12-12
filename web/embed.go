package web

import "embed"

// DistFS holds the compiled Astro frontend assets under web/dist.
//
//go:embed all:dist
var DistFS embed.FS
