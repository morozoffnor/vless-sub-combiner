package handlers

import (
	"database/sql"
	"encoding/json"
	"net/http"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
	"github.com/igormorozov/vless-sub-combiner/models"
)

func ListKeys(db *sql.DB) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		subID := chi.URLParam(r, "id")
		rows, err := db.QueryContext(r.Context(),
			`SELECT id, subscription_id, label, uri, position, created_at
			 FROM keys WHERE subscription_id = ? ORDER BY position, created_at`, subID)
		if err != nil {
			http.Error(w, err.Error(), http.StatusInternalServerError)
			return
		}
		defer rows.Close()

		keys := []models.Key{}
		for rows.Next() {
			var k models.Key
			if err := rows.Scan(&k.ID, &k.SubscriptionID, &k.Label, &k.URI, &k.Position, &k.CreatedAt); err != nil {
				http.Error(w, err.Error(), http.StatusInternalServerError)
				return
			}
			keys = append(keys, k)
		}
		json.NewEncoder(w).Encode(keys)
	}
}

func AddKey(db *sql.DB) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		subID := chi.URLParam(r, "id")

		var body struct {
			Label    string `json:"label"`
			URI      string `json:"uri"`
			Position int    `json:"position"`
		}
		if err := json.NewDecoder(r.Body).Decode(&body); err != nil || body.URI == "" {
			http.Error(w, "uri required", http.StatusBadRequest)
			return
		}

		// verify subscription exists
		var exists int
		if err := db.QueryRowContext(r.Context(),
			`SELECT COUNT(*) FROM subscriptions WHERE id = ?`, subID).Scan(&exists); err != nil || exists == 0 {
			http.Error(w, "subscription not found", http.StatusNotFound)
			return
		}

		k := models.Key{
			ID:             uuid.New().String(),
			SubscriptionID: subID,
			Label:          body.Label,
			URI:            body.URI,
			Position:       body.Position,
			CreatedAt:      time.Now(),
		}

		_, err := db.ExecContext(r.Context(),
			`INSERT INTO keys (id, subscription_id, label, uri, position, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
			k.ID, k.SubscriptionID, k.Label, k.URI, k.Position, k.CreatedAt)
		if err != nil {
			http.Error(w, err.Error(), http.StatusInternalServerError)
			return
		}

		w.WriteHeader(http.StatusCreated)
		json.NewEncoder(w).Encode(k)
	}
}

func DeleteKey(db *sql.DB) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		keyID := chi.URLParam(r, "keyId")
		res, err := db.ExecContext(r.Context(),
			`DELETE FROM keys WHERE id = ?`, keyID)
		if err != nil {
			http.Error(w, err.Error(), http.StatusInternalServerError)
			return
		}
		n, _ := res.RowsAffected()
		if n == 0 {
			http.Error(w, "not found", http.StatusNotFound)
			return
		}
		w.WriteHeader(http.StatusNoContent)
	}
}
