package main

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestInput(t *testing.T) {
	calls := 0
	r := router(func(_ context.Context, text string) (Minutes, error) {
		calls++
		if text != "Тест" {
			t.Fatalf("unexpected input %q", text)
		}
		return Minutes{Summary: "Пример", Tasks: []Task{}}, nil
	})
	for _, test := range []struct {
		body string
		want int
	}{
		{"{", 400}, {`{}`, 400}, {`{"text":"  \n\t"}`, 400},
		{`{"text":"` + strings.Repeat("я", 40001) + `"}`, 413},
		{`{"text":" Тест "}`, 200},
	} {
		w := post(r, test.body)
		if w.Code != test.want {
			t.Errorf("got %d, want %d", w.Code, test.want)
		}
		if w.Code == 200 && !strings.Contains(w.Body.String(), `"tasks":[]`) {
			t.Error("expected an explicit empty list")
		}
	}
	if calls != 1 {
		t.Errorf("expected 1 call, got %d", calls)
	}
}

func post(r http.Handler, body string) *httptest.ResponseRecorder {
	w := httptest.NewRecorder()
	req := httptest.NewRequest("POST", "/api/summarize", strings.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	r.ServeHTTP(w, req)
	return w
}

func TestFailures(t *testing.T) {
	for err, status := range map[error]int{context.DeadlineExceeded: 504, errBusy: 429, errors.New("secret"): 502} {
		r := router(func(context.Context, string) (Minutes, error) { return Minutes{}, err })
		w := post(r, `{"text":"Привет"}`)
		if w.Code != status || strings.Contains(w.Body.String(), "secret") {
			t.Errorf("unexpected response %d %s", w.Code, w.Body.String())
		}
	}
}

func TestMalformedMinutes(t *testing.T) {
	for _, content := range []string{" ", `{"summary":"ok"}`, `{"summary":"","tasks":[]}`, `{"summary":"ok","tasks":[{}]}`} {
		if _, err := parseMinutes(content, ""); err == nil {
			t.Errorf("accepted %s", content)
		}
	}
}

func TestDeepSeek(t *testing.T) {
	mock := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Header.Get("Authorization") != "Bearer token" {
			t.Error("missing authorization")
		}
		var body struct{ Messages []struct{ Content string } }
		if json.NewDecoder(r.Body).Decode(&body) != nil || len(body.Messages) != 2 || body.Messages[1].Content != "Аня подготовит макет." {
			t.Error("bad messages")
		}
		json.NewEncoder(w).Encode(map[string]any{"choices": []any{map[string]any{
			"finish_reason": "stop", "message": map[string]string{"content": `{"summary":"Макет","tasks":[{"title":"Подготовить макет","owner":"Аня","deadline":"завтра"}]}`},
		}}})
	}))
	defer mock.Close()
	d := deepSeek{client: mock.Client(), endpoint: mock.URL, key: "token", model: "test"}
	m, err := d.summarize(context.Background(), "Аня подготовит макет.")
	if err != nil || len(m.Tasks) != 1 || m.Tasks[0].Owner != "Аня" || m.Tasks[0].Deadline != "" {
		t.Fatalf("%+v %v", m, err)
	}
}
