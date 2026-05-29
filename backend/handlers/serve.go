package handlers

import (
	"database/sql"
	"encoding/base64"
	"net/http"
	"strings"

	"github.com/go-chi/chi/v5"
)

func ServeSubscription(db *sql.DB) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		slug := chi.URLParam(r, "slug")

		var subID string
		if err := db.QueryRowContext(r.Context(),
			`SELECT id FROM subscriptions WHERE slug = ?`, slug).Scan(&subID); err != nil {
			http.Error(w, "not found", http.StatusNotFound)
			return
		}

		rows, err := db.QueryContext(r.Context(),
			`SELECT uri FROM keys WHERE subscription_id = ? ORDER BY position, created_at`, subID)
		if err != nil {
			http.Error(w, err.Error(), http.StatusInternalServerError)
			return
		}
		defer rows.Close()

		var uris []string
		for rows.Next() {
			var uri string
			if err := rows.Scan(&uri); err != nil {
				http.Error(w, err.Error(), http.StatusInternalServerError)
				return
			}
			uris = append(uris, uri)
		}

		encoded := base64.StdEncoding.EncodeToString([]byte(strings.Join(uris, "\n")))
		w.Header().Set("Content-Type", "text/plain; charset=utf-8")
		w.Write([]byte(encoded))
	}
}
