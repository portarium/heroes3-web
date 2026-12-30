# Browser targets. Keep CMake's generated Makefiles in their build trees.
JOBS ?= 4
WEB_BUILD := out/build/web-vanilla
WEB_DIST := out/dist/web
LAUNCHER_DIR ?= out/web-launcher
LAUNCHER_REF ?= main
# Resolve the executable before GNU Make encounters the SDK's cmake/ directory.
CMAKE := $(shell command -v cmake)
ifdef EMSDK
export EMSCRIPTEN_ROOT ?= $(EMSDK)/upstream/emscripten
endif

.PHONY: web web-dist web-test web-serve web-clean
web:
	"$(CMAKE)" --preset web-vanilla
	"$(CMAKE)" --build --preset web-vanilla --parallel $(JOBS)

# CI gets a clean checkout on every run. A local clone can be supplied
# with LAUNCHER_DIR to test changes across the two projects.
ifeq ($(LAUNCHER_DIR),out/web-launcher)
$(LAUNCHER_DIR)/package.json:
	git clone --depth 1 --branch $(LAUNCHER_REF) https://github.com/portarium/web-launcher.git $(LAUNCHER_DIR)

$(LAUNCHER_DIR)/package-lock.json: $(LAUNCHER_DIR)/package.json
	@test -f $@

web-launcher: $(LAUNCHER_DIR)/node_modules/.portarium-ready
$(LAUNCHER_DIR)/node_modules/.portarium-ready: $(LAUNCHER_DIR)/package.json $(LAUNCHER_DIR)/package-lock.json
	npm ci --prefix $(LAUNCHER_DIR) --no-audit --no-fund
	touch $@
else
web-launcher:
	@test -d $(LAUNCHER_DIR)/node_modules || (echo "Run npm ci in $(LAUNCHER_DIR)"; exit 1)
endif
.PHONY: web-launcher

ifneq ($(ENGINE_CACHED),true)
web-dist: web
endif
web-dist: web-launcher
	"$$(command -v node)" $(LAUNCHER_DIR)/tools/build-port.mjs $(WEB_BUILD)/web $(WEB_DIST) vcmiclient.js vcmiclient.wasm vcmiclient.data
	cp web/isolation.js license.txt $(WEB_DIST)/

web-test: web-launcher
	LAUNCHER_DIR=$(LAUNCHER_DIR) "$$(command -v node)" --test web/files.test.mjs

web-serve: web-dist
	python3 web/serve.py

web-clean:
	rm -rf $(WEB_BUILD) $(WEB_DIST)
