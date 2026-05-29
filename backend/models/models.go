package models

import "time"

type Subscription struct {
	ID        string    `json:"id"`
	Slug      string    `json:"slug"`
	Name      string    `json:"name"`
	CreatedAt time.Time `json:"created_at"`
}

type Key struct {
	ID             string    `json:"id"`
	SubscriptionID string    `json:"subscription_id"`
	Label          string    `json:"label"`
	URI            string    `json:"uri"`
	Position       int       `json:"position"`
	CreatedAt      time.Time `json:"created_at"`
}
