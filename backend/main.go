package main

import (
	"log"
	"net/http"
	"os"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	appdb "github.com/igormorozov/vless-sub-combiner/db"
	"github.com/igormorozov/vless-sub-combiner/handlers"
)

func main() {
	dbPath := os.Getenv("DB_PATH")
	if dbPath == "" {
		dbPath = "./data.sqlite"
	}
	adminSecret := os.Getenv("ADMIN_SECRET")

	db, err := appdb.Open(dbPath)
	if err != nil {
		log.Fatalf("open db: %v", err)
	}
	defer db.Close()

	r := chi.NewRouter()
	r.Use(middleware.Logger)
	r.Use(middleware.Recoverer)
	r.Use(func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			w.Header().Set("Access-Control-Allow-Origin", "*")
			w.Header().Set("Access-Control-Allow-Methods", "GET,POST,DELETE,OPTIONS")
			w.Header().Set("Access-Control-Allow-Headers", "Content-Type,Authorization")
			if r.Method == http.MethodOptions {
				w.WriteHeader(http.StatusNoContent)
				return
			}
			next.ServeHTTP(w, r)
		})
	})

	// public subscription endpoint
	r.Get("/sub/{slug}", handlers.ServeSubscription(db))

	// protected API
	r.Group(func(r chi.Router) {
		if adminSecret != "" {
			r.Use(bearerAuth(adminSecret))
		}
		r.Get("/api/subscriptions", handlers.ListSubscriptions(db))
		r.Post("/api/subscriptions", handlers.CreateSubscription(db))
		r.Delete("/api/subscriptions/{id}", handlers.DeleteSubscription(db))
		r.Get("/api/subscriptions/{id}/keys", handlers.ListKeys(db))
		r.Post("/api/subscriptions/{id}/keys", handlers.AddKey(db))
		r.Delete("/api/subscriptions/{id}/keys/{keyId}", handlers.DeleteKey(db))
	})

	// static frontend
	staticDir := os.Getenv("STATIC_DIR")
	if staticDir == "" {
		staticDir = "./static"
	}
	if _, err := os.Stat(staticDir); err == nil {
		r.Handle("/*", http.FileServer(http.Dir(staticDir)))
	}

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}
	log.Printf("listening on :%s", port)
	log.Fatal(http.ListenAndServe(":"+port, r))
}

func bearerAuth(secret string) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			auth := r.Header.Get("Authorization")
			if auth != "Bearer "+secret {
				http.Error(w, "unauthorized", http.StatusUnauthorized)
				return
			}
			next.ServeHTTP(w, r)
		})
	}
}
