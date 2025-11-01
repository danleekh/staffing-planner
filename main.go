package main

import (
	"context"
	"embed"
	"log"

	"github.com/wailsapp/wails/v2"
	"github.com/wailsapp/wails/v2/pkg/options"

	"staffing-plan/backend"
)

//go:embed frontend/dist
var assets embed.FS

func main() {
	app := backend.NewApp()

	err := wails.Run(&options.App{
		Title:  "planviz",
		Width:  1200,
		Height: 800,
		Assets: assets,
		OnStartup: func(ctx context.Context) {
			app.Startup(ctx)
		},
		Bind: []interface{}{
			app, // exposes GetSchedule()
		},
	})
	if err != nil {
		log.Fatal(err)
	}
}
