set(web_output "${CMAKE_BINARY_DIR}/web")
set_target_properties(vcmiclient PROPERTIES RUNTIME_OUTPUT_DIRECTORY "${web_output}")

target_link_options(vcmiclient PRIVATE
	-O1 -sPROXY_TO_PTHREAD
	-sALLOW_MEMORY_GROWTH -sINITIAL_MEMORY=256MB -sSTACK_SIZE=8MB
	-sDEFAULT_PTHREAD_STACK_SIZE=4MB -sPTHREAD_POOL_SIZE=4
	-sEXPORTED_RUNTIME_METHODS=FS,IDBFS,ENV,addRunDependency,removeRunDependency
	-lidbfs.js)
foreach(dir config scripts Mods/vcmi)
	file(GLOB_RECURSE assets CONFIGURE_DEPENDS "${CMAKE_SOURCE_DIR}/${dir}/*")
	set_property(TARGET vcmiclient APPEND PROPERTY LINK_DEPENDS ${assets})
	target_link_options(vcmiclient PRIVATE "SHELL:--preload-file '${CMAKE_SOURCE_DIR}/${dir}@/${dir}'")
endforeach()
