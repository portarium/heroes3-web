include(FetchContent)
if(POLICY CMP0135)
	cmake_policy(SET CMP0135 NEW)
endif()

set(TBB_TEST OFF)
set(TBB_STRICT OFF)
set(TBBMALLOC_BUILD OFF)
set(TBB_DISABLE_HWLOC_AUTOMATIC_SEARCH ON)
set(BUILD_SHARED_LIBS OFF)
FetchContent_Declare(onetbb
	URL https://codeload.github.com/uxlfoundation/oneTBB/tar.gz/refs/tags/v2022.3.0
	URL_HASH SHA256=01598a46c1162c27253a0de0236f520fd8ee8166e9ebb84a4243574f88e6e50a)
FetchContent_MakeAvailable(onetbb)

# Compile only the components needed by the client from the upstream source archives.
FetchContent_Declare(webboost
	URL https://archives.boost.io/release/1.90.0/source/boost_1_90_0.tar.bz2
	URL_HASH SHA256=49551aff3b22cbc5c5a9ed3dbc92f0e23ea50a0f7325b0d198b705e8ee3fc305
	SOURCE_SUBDIR unused)
FetchContent_Declare(weblua
	URL https://www.lua.org/ftp/lua-5.4.8.tar.gz
	URL_HASH SHA256=4f18ddae154e793e46eeab727c59ef1c0c0c2b744e7b94219710d76f530629ae
	SOURCE_SUBDIR unused)
FetchContent_Declare(webzip
	URL https://github.com/madler/zlib/releases/download/v1.3.1/zlib-1.3.1.tar.gz
	    https://zlib.net/fossils/zlib-1.3.1.tar.gz
	URL_HASH SHA256=9a93b2b7dfdac77ceba5a558a580e74667dd6fede4585b91eefb60f03b72df23
	SOURCE_SUBDIR unused)
FetchContent_Declare(websquish
	URL https://deb.debian.org/debian/pool/main/libs/libsquish/libsquish_1.15.orig.tar.gz
	URL_HASH SHA256=628796eeba608866183a61d080d46967c9dda6723bc0a3ec52324c85d2147269
	SOURCE_SUBDIR unused)
FetchContent_MakeAvailable(webboost weblua webzip websquish)

add_library(webboost INTERFACE)
target_include_directories(webboost SYSTEM INTERFACE ${webboost_SOURCE_DIR})
add_library(Boost::boost ALIAS webboost)
foreach(component filesystem program_options)
	file(GLOB sources "${webboost_SOURCE_DIR}/libs/${component}/src/*.cpp")
	add_library(web_${component} STATIC ${sources})
	target_link_libraries(web_${component} PUBLIC webboost)
	add_library(Boost::${component} ALIAS web_${component})
endforeach()

file(GLOB sources "${weblua_SOURCE_DIR}/src/*.c")
list(FILTER sources EXCLUDE REGEX "/lua(c)?\\.c$")
add_library(weblua STATIC ${sources})
target_include_directories(weblua PUBLIC ${weblua_SOURCE_DIR}/src)
add_library(Lua::Lua ALIAS weblua)

set(zip_dir ${webzip_SOURCE_DIR}/contrib/minizip)
add_library(webzip STATIC ${zip_dir}/ioapi.c ${zip_dir}/zip.c ${zip_dir}/unzip.c)
target_include_directories(webzip PUBLIC ${webzip_SOURCE_DIR}/contrib)
add_library(minizip::minizip ALIAS webzip)

file(GLOB sources "${websquish_SOURCE_DIR}/*.cpp")
add_library(websquish STATIC ${sources})
target_include_directories(websquish PUBLIC ${websquish_SOURCE_DIR})
add_library(libsquish::libsquish ALIAS websquish)

# Emscripten supplies iconv in libc and builds these ports in its sysroot.
add_library(Iconv::Iconv INTERFACE IMPORTED)
foreach(port ZLIB::ZLIB SDL2::SDL2 SDL2::Image SDL2::Mixer SDL2::TTF)
	add_library(${port} INTERFACE IMPORTED)
endforeach()
set(web_ports --use-port=zlib --use-port=sdl2 --use-port=sdl2_image:formats=png,jpg
	--use-port=sdl2_mixer:formats=mp3,ogg --use-port=sdl2_ttf)
add_compile_options(${web_ports})
add_link_options(${web_ports})
target_compile_options(webzip PRIVATE --use-port=zlib)
