package main

import (
	"context"
	"errors"
	"log"
	"net/http"
	"os"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/gin-gonic/gin"
)

type summarizeFunc func(context.Context, string) (Minutes, error)

func router(summarize summarizeFunc) *gin.Engine {
	r := gin.New()
	r.Use(gin.Recovery())
	r.GET("/api/health", func(c *gin.Context) { c.JSON(200, gin.H{"status": "ok"}) })
	// Bound concurrent paid requests even when running without Nginx.
	slots := make(chan struct{}, 3)
	r.POST("/api/summarize", func(c *gin.Context) {
		c.Header("Cache-Control", "no-store")
		if c.ContentType() != "application/json" {
			c.JSON(415, gin.H{"error": "Ожидается запрос в формате JSON."})
			return
		}
		c.Request.Body = http.MaxBytesReader(c.Writer, c.Request.Body, 256<<10)
		var input struct {
			Text string `json:"text"`
		}
		if err := c.ShouldBindJSON(&input); err != nil {
			c.JSON(400, gin.H{"error": "Не удалось прочитать текст. Проверьте размер и формат запроса."})
			return
		}
		if utf8.RuneCountInString(input.Text) > 40000 {
			c.JSON(413, gin.H{"error": "Сократите текст до 40 000 символов."})
			return
		}
		input.Text = strings.TrimSpace(input.Text)
		if input.Text == "" {
			c.JSON(400, gin.H{"error": "Введите текст встречи."})
			return
		}
		select {
		case slots <- struct{}{}:
			defer func() { <-slots }()
		default:
			c.JSON(429, gin.H{"error": "Сервис занят. Повторите через минуту."})
			return
		}
		result, err := summarize(c.Request.Context(), input.Text)
		switch {
		case errors.Is(err, context.Canceled):
			return
		case errors.Is(err, context.DeadlineExceeded):
			c.JSON(504, gin.H{"error": "Ответ занял слишком много времени. Попробуйте ещё раз."})
		case errors.Is(err, errBusy):
			c.JSON(429, gin.H{"error": "Слишком много запросов. Повторите через минуту."})
		case err != nil:
			log.Printf("summarize: %v", err)
			c.JSON(502, gin.H{"error": "Не удалось получить итоги от DeepSeek. Попробуйте ещё раз."})
		default:
			c.JSON(200, result)
		}
	})
	return r
}

func main() {
	key := strings.TrimSpace(os.Getenv("DEEPSEEK_API_KEY"))
	if key == "" {
		log.Fatal("DEEPSEEK_API_KEY is required")
	}
	model := os.Getenv("DEEPSEEK_MODEL")
	if model == "" {
		model = "deepseek-v4-pro"
	}
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}
	d := deepSeek{
		client:   &http.Client{Timeout: 60 * time.Second},
		endpoint: "https://api.deepseek.com/chat/completions",
		key:      key, model: model,
	}
	gin.SetMode(gin.ReleaseMode)
	server := http.Server{
		Addr: os.Getenv("HOST") + ":" + port, Handler: router(d.summarize),
		ReadHeaderTimeout: 5 * time.Second, ReadTimeout: 10 * time.Second,
		WriteTimeout: 75 * time.Second, IdleTimeout: 90 * time.Second,
	}
	log.Println("Meetly listening on", port)
	log.Fatal(server.ListenAndServe())
}
