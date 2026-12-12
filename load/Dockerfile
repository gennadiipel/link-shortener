FROM golang:1.26-alpine AS build
WORKDIR /src
COPY redirect.go .
RUN --mount=type=cache,target=/root/.cache/go-build CGO_ENABLED=0 go build -trimpath -o /load redirect.go

FROM scratch
COPY --from=build /load /load
ENTRYPOINT ["/load", "--docker"]
