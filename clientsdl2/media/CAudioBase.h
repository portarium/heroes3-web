/*
 * CAudioBase.h, part of VCMI engine
 *
 * Authors: listed in file AUTHORS in main folder
 *
 * License: GNU General Public License v2.0 or later
 * Full text of license available in license.txt file, in main folder
 *
 */
#pragma once

#ifdef __EMSCRIPTEN__
#include <emscripten/proxying.h>
#include <emscripten/threading.h>
#endif

// SDL2's Web Audio driver has no mixer lock. Track changes and decoding must run on the same thread.
template<typename Function, typename... Args>
auto callMixer(Function function, Args... args)
{
#ifdef __EMSCRIPTEN__
	if(!emscripten_is_main_runtime_thread())
	{
		emscripten::ProxyingQueue queue;
		using Result = decltype(function(args...));
		std::conditional_t<std::is_void_v<Result>, std::monostate, Result> result{};
		if(!queue.proxySync(emscripten_main_runtime_thread_id(), [&]()
		{
			if constexpr(std::is_void_v<Result>)
				function(args...);
			else
				result = function(args...);
		}))
			throw std::runtime_error("Cannot schedule SDL mixer call on the browser thread");
		if constexpr(!std::is_void_v<Result>)
			return result;
		else
			return;
	}
#endif
	return function(args...);
}

class CAudioBase : boost::noncopyable
{
	static int initializationCounter;
	static bool initializeSuccess;

protected:
	bool isInitialized() const;

	CAudioBase();
	~CAudioBase();
};
